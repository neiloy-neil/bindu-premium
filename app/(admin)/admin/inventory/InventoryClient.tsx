"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertCircle, Upload, Download } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { toast } from "sonner"
import { Save, RotateCcw } from "lucide-react"

type Variant = {
  id: string
  productName: string
  categoryName: string
  size: string
  color: string
  sku: string
  stock: number
  productId: string
  basePrice: number
  price: number
  costPrice: number
  comparePrice: number | null
}

type Row = Variant & { dirty: boolean }

const margin = (price: number, cost: number) => (price > 0 ? ((price - cost) / price) * 100 : null)
const num = (v: string) => (v.trim() === "" ? NaN : Number(v))

type Category = {
  id: string
  name: string
}

export function InventoryClient({ 
  data, 
  categories, 
  lowStockCount 
}: { 
  data: Variant[]
  categories: Category[]
  lowStockCount: number
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [rows, setRows] = useState<Row[]>(data.map((v) => ({ ...v, dirty: false })))
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  useEffect(() => {
    setRows(data.map((v) => ({ ...v, dirty: false })))
  }, [data])
  const localData = rows
  const dirtyRows = rows.filter((r) => r.dirty)

  const edit = (id: string, patch: Partial<Variant>) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch, dirty: true } : r)))

  const invalidRow = (r: Row) =>
    !Number.isInteger(r.stock) || r.stock < 0 ||
    !Number.isFinite(r.price) || r.price < 0 ||
    !Number.isFinite(r.costPrice) || r.costPrice < 0 ||
    (r.comparePrice !== null && (!Number.isFinite(r.comparePrice) || r.comparePrice < 0))

  const discard = () => setRows(data.map((v) => ({ ...v, dirty: false })))

  const requestSave = () => {
    if (dirtyRows.some(invalidRow)) {
      toast.error("Fix invalid numbers (negative or empty values) before saving")
      return
    }
    if (dirtyRows.length > 1) setConfirmOpen(true)
    else saveAll()
  }

  const saveAll = async () => {
    setConfirmOpen(false)
    setSaving(true)
    try {
      const res = await fetch("/api/admin/inventory/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: dirtyRows.map((r) => ({
            variantId: r.id,
            stock: r.stock,
            price: r.price,
            costPrice: r.costPrice,
            comparePrice: r.comparePrice,
          })),
        }),
      })
      const json = await res.json()
      if (res.ok) {
        const failed: string[] = json.failedVariantIds || []
        setRows((prev) => prev.map((r) => (r.dirty && !failed.includes(r.id) ? { ...r, dirty: false } : r)))
        toast.success(`Saved ${json.succeeded} variant${json.succeeded === 1 ? "" : "s"}${json.failed ? `, ${json.failed} failed` : ""}`)
        router.refresh()
      } else {
        toast.error(json.error || "Save failed")
      }
    } catch {
      toast.error("Network error while saving")
    } finally {
      setSaving(false)
    }
  }
  const [bulkLoading, setBulkLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleBulkImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setBulkLoading(true)
    try {
      const text = await file.text()
      const res = await fetch("/api/admin/inventory/bulk", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: text,
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(`Updated ${data.succeeded} variants${data.failed ? `, ${data.failed} failed` : ""}`)
        router.refresh()
      } else {
        toast.error(data.error || "Import failed")
      }
    } catch {
      toast.error("Failed to read file")
    } finally {
      setBulkLoading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const downloadTemplate = () => {
    const csv = "variantId,stock\n" + localData.slice(0, 3).map(v => `${v.id},${v.stock}`).join("\n")
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = "inventory-template.csv"; a.click()
    URL.revokeObjectURL(url)
  }

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value !== "all") {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    router.push(`/admin/inventory?${params.toString()}`)
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-wrap gap-2 flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Variants</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockCount}</div>
            <p className="text-xs text-muted-foreground">Variants with 1–5 units left (out-of-stock is separate)</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-wrap gap-2 flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bulk Stock Update</CardTitle>
            <Upload className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs text-muted-foreground">Upload CSV: variantId, stock</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={downloadTemplate} className="flex items-center gap-1 text-xs border rounded px-2 py-1 hover:bg-muted transition-colors">
                <Download className="h-3 w-3" /> Template
              </button>
              <label className={`flex items-center gap-1 text-xs border rounded px-2 py-1 cursor-pointer hover:bg-muted transition-colors ${bulkLoading ? "opacity-50" : ""}`}>
                <Upload className="h-3 w-3" /> {bulkLoading ? "Importing…" : "Import CSV"}
                <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleBulkImport} disabled={bulkLoading} />
              </label>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <Select 
          value={searchParams.get("category") || "all"} 
          onValueChange={(val) => handleFilterChange("category", val || "")}
        >
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map(c => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select 
          value={searchParams.get("stock") || "all"} 
          onValueChange={(val) => handleFilterChange("stock", val || "")}
        >
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Stock Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stock Status</SelectItem>
            <SelectItem value="in_stock">In Stock (5+)</SelectItem>
            <SelectItem value="low_stock">Low Stock (1-5)</SelectItem>
            <SelectItem value="out_of_stock">Out of Stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {dirtyRows.length > 0 && (
        <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#FF6A00]/40 bg-orange-50 p-3 text-sm shadow-sm">
          <span className="font-medium text-[#071B3B]">{dirtyRows.length} unsaved change{dirtyRows.length === 1 ? "" : "s"}</span>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={discard} disabled={saving} className="gap-1">
              <RotateCcw className="h-3.5 w-3.5" /> Discard
            </Button>
            <Button size="sm" onClick={requestSave} disabled={saving} className="gap-1 bg-[#FF6A00] text-white hover:bg-[#e55f00]">
              <Save className="h-3.5 w-3.5" /> {saving ? "Saving..." : "Save all"}
            </Button>
          </div>
        </div>
      )}

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {localData.length === 0 ? (
          <p className="rounded-md border bg-white p-6 text-center text-sm text-muted-foreground">No inventory found.</p>
        ) : (
          localData.map((v) => {
            const m = margin(v.price, v.costPrice)
            return (
              <div key={v.id} className={`space-y-2 rounded-md border bg-white p-3 ${v.dirty ? "border-[#FF6A00]" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{v.productName}</p>
                    <p className="text-xs text-muted-foreground">{v.size} - {v.color} · {v.sku}</p>
                  </div>
                  <StockBadge stock={v.stock} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <LabeledInput label="Price" value={v.price} onChange={(n) => edit(v.id, { price: n })} />
                  <LabeledInput label="Cost" value={v.costPrice} onChange={(n) => edit(v.id, { costPrice: n })} />
                  <LabeledInput label="Compare" value={v.comparePrice} nullable onChange={(n) => edit(v.id, { comparePrice: Number.isNaN(n) ? null : n })} />
                  <LabeledInput label="Stock" value={v.stock} onChange={(n) => edit(v.id, { stock: n })} />
                </div>
                <p className="text-xs text-muted-foreground">Margin: {m === null ? "—" : `${m.toFixed(1)}%`}</p>
              </div>
            )
          })
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden rounded-md border bg-white md:block dark:bg-neutral-950">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className="hidden lg:table-cell">Category</TableHead>
              <TableHead>Variant</TableHead>
              <TableHead className="hidden xl:table-cell">SKU</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Cost</TableHead>
              <TableHead className="hidden lg:table-cell text-right">Compare</TableHead>
              <TableHead className="text-right">Margin</TableHead>
              <TableHead className="text-right">Stock</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {localData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="h-24 text-center">No inventory found.</TableCell>
              </TableRow>
            ) : (
              localData.map((v) => {
                const m = margin(v.price, v.costPrice)
                return (
                  <TableRow key={v.id} className={v.dirty ? "bg-orange-50/60" : ""}>
                    <TableCell className="font-medium">{v.productName}</TableCell>
                    <TableCell className="hidden lg:table-cell">{v.categoryName}</TableCell>
                    <TableCell>{v.size} - {v.color}</TableCell>
                    <TableCell className="hidden xl:table-cell">{v.sku}</TableCell>
                    <TableCell><StockBadge stock={v.stock} /></TableCell>
                    <TableCell className="text-right"><NumCell value={v.price} onChange={(n) => edit(v.id, { price: n })} /></TableCell>
                    <TableCell className="text-right"><NumCell value={v.costPrice} onChange={(n) => edit(v.id, { costPrice: n })} /></TableCell>
                    <TableCell className="hidden lg:table-cell text-right"><NumCell value={v.comparePrice} nullable onChange={(n) => edit(v.id, { comparePrice: Number.isNaN(n) ? null : n })} /></TableCell>
                    <TableCell className={`text-right text-xs font-medium ${m !== null && m < 0 ? "text-red-600" : ""}`}>{m === null ? "—" : `${m.toFixed(1)}%`}</TableCell>
                    <TableCell className="text-right"><NumCell value={v.stock} onChange={(n) => edit(v.id, { stock: n })} /></TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Save {dirtyRows.length} variants?</DialogTitle>
            <DialogDescription>
              Prices, costs and stock will change on the live store immediately. Restocked variants notify back-in-stock subscribers.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button onClick={saveAll} className="bg-[#FF6A00] text-white hover:bg-[#e55f00]">Confirm &amp; save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) return <Badge variant="destructive">Out of Stock</Badge>
  if (stock <= 5) return <Badge variant="secondary" className="bg-yellow-500 text-white hover:bg-yellow-600">Low Stock</Badge>
  return <Badge variant="default" className="bg-green-500 text-white hover:bg-green-600">In Stock</Badge>
}

function NumCell({ value, onChange, nullable }: { value: number | null; onChange: (n: number) => void; nullable?: boolean }) {
  return (
    <Input
      type="number"
      min={0}
      inputMode="decimal"
      className="ml-auto w-24 text-right"
      value={value === null || Number.isNaN(value) ? "" : value}
      placeholder={nullable ? "—" : undefined}
      onChange={(e) => onChange(num(e.target.value))}
    />
  )
}

function LabeledInput({ label, value, onChange, nullable }: { label: string; value: number | null; onChange: (n: number) => void; nullable?: boolean }) {
  return (
    <label className="block text-xs text-muted-foreground">
      {label}
      <Input
        type="number"
        min={0}
        inputMode="decimal"
        className="mt-1 w-full"
        value={value === null || Number.isNaN(value) ? "" : value}
        placeholder={nullable ? "none" : undefined}
        onChange={(e) => onChange(num(e.target.value))}
      />
    </label>
  )
}
