"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Edit, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DuplicateButton } from "./DuplicateButton"

export type ProductRow = {
  id: string
  name: string
  categoryName: string
  price: number
  totalStock: number
  variantCount: number
  isActive: boolean
}

const TYPED_CONFIRM_THRESHOLD = 10

export default function ProductsTable({ products }: { products: ProductRow[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState("")
  const [busy, setBusy] = useState(false)
  const headerCheckbox = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setSelected((prev) => {
      const visible = new Set(products.map((p) => p.id))
      const next = new Set([...prev].filter((id) => visible.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [products])

  const allSelected = products.length > 0 && selected.size === products.length
  const someSelected = selected.size > 0 && !allSelected

  useEffect(() => {
    if (headerCheckbox.current) headerCheckbox.current.indeterminate = someSelected
  }, [someSelected])

  const selectedRows = useMemo(() => products.filter((p) => selected.has(p.id)), [products, selected])
  const needsTyping = selected.size >= TYPED_CONFIRM_THRESHOLD
  const canConfirm = !busy && (!needsTyping || typed.trim() === "DELETE")

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(products.map((p) => p.id)))

  async function confirmDelete() {
    setBusy(true)
    try {
      const res = await fetch("/api/admin/products/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", ids: [...selected] }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Bulk delete failed")

      if (data.deleted > 0) toast.success(`Deleted ${data.deleted} product${data.deleted === 1 ? "" : "s"}.`)
      if (data.archived > 0) {
        toast.warning(
          `${data.archived} product${data.archived === 1 ? " was" : "s were"} deactivated instead of deleted: ${data.archivedNames.slice(0, 3).join(", ")}${data.archivedNames.length > 3 ? "…" : ""}`,
          { duration: 8000 }
        )
      }
      setSelected(new Set())
      setOpen(false)
      setTyped("")
      router.refresh()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {selected.size > 0 && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-muted/60 border-y" role="status" aria-live="polite">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())} className="gap-1">
              <X className="h-4 w-4" /> Clear
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setOpen(true)} className="gap-1">
              <Trash2 className="h-4 w-4" /> Delete selected
            </Button>
          </div>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <input
                ref={headerCheckbox}
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                disabled={products.length === 0}
                aria-label="Select all products on this page"
                className="h-4 w-4 cursor-pointer accent-[#071B3B]"
              />
            </TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Stock (Variants)</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                No products found.
              </TableCell>
            </TableRow>
          )}
          {products.map((product) => (
            <TableRow key={product.id} data-state={selected.has(product.id) ? "selected" : undefined}>
              <TableCell>
                <input
                  type="checkbox"
                  checked={selected.has(product.id)}
                  onChange={() => toggle(product.id)}
                  aria-label={`Select ${product.name}`}
                  className="h-4 w-4 cursor-pointer accent-[#071B3B]"
                />
              </TableCell>
              <TableCell className="font-medium">{product.name}</TableCell>
              <TableCell>{product.categoryName}</TableCell>
              <TableCell>৳{product.price.toLocaleString()}</TableCell>
              <TableCell>
                {product.totalStock} <span className="text-xs text-muted-foreground">({product.variantCount} variants)</span>
              </TableCell>
              <TableCell>
                <Badge variant={product.isActive ? "default" : "secondary"}>{product.isActive ? "Active" : "Inactive"}</Badge>
              </TableCell>
              <TableCell className="text-right">
                <DuplicateButton productId={product.id} />
                <Link href={`/admin/products/${product.id}`}>
                  <Button variant="ghost" size="icon">
                    <Edit className="h-4 w-4" />
                  </Button>
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={open} onOpenChange={(v) => { if (!busy) { setOpen(v); if (!v) setTyped("") } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {selected.size} product{selected.size === 1 ? "" : "s"}?</DialogTitle>
            <DialogDescription>
              This permanently removes the selected products, their photos and variants. Products that already have orders can&apos;t be
              deleted, so they are deactivated (hidden from the store) instead.
            </DialogDescription>
          </DialogHeader>

          <ul className="max-h-40 overflow-y-auto text-sm space-y-1 border rounded-md p-3 bg-muted/30">
            {selectedRows.slice(0, 8).map((p) => (
              <li key={p.id} className="truncate">{p.name}</li>
            ))}
            {selectedRows.length > 8 && <li className="text-muted-foreground">…and {selectedRows.length - 8} more</li>}
          </ul>

          {needsTyping && (
            <div className="space-y-2">
              <label htmlFor="bulk-delete-confirm" className="text-sm">
                Type <span className="font-mono font-bold">DELETE</span> to confirm
              </label>
              <Input id="bulk-delete-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => { setOpen(false); setTyped("") }} disabled={busy}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={!canConfirm}>
              {busy ? "Deleting…" : `Delete ${selected.size}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
