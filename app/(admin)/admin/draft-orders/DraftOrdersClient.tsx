"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Copy, ExternalLink, Loader2, PackageCheck, Trash2, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export type QuoteRow = {
  id: string
  orderNumber: string
  customer: string
  phone: string
  email: string | null
  itemCount: number
  total: number
  createdAt: string
}

export type CartRow = {
  id: string
  customer: string
  email: string | null
  items: { name: string; quantity: number }[]
  subtotal: number
  discount: number
  total: number
  status: string
  note: string | null
  expiresAt: string | null
  createdAt: string
}

type Pending =
  | { kind: "convert"; row: QuoteRow }
  | { kind: "delete"; row: CartRow }
  | null

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })

function CartStatus({ cart }: { cart: CartRow }) {
  const expired = cart.status === "OPEN" && cart.expiresAt && new Date(cart.expiresAt).getTime() < Date.now()
  if (expired) return <Badge variant="secondary">Expired</Badge>
  if (cart.status === "OPEN") return <Badge>Open</Badge>
  if (cart.status === "COMPLETED") return <Badge variant="outline" className="border-bindu-success text-bindu-success">Completed</Badge>
  return <Badge variant="secondary">Cancelled</Badge>
}

export default function DraftOrdersClient({
  tab,
  quotes,
  carts,
}: {
  tab: "quotes" | "carts"
  quotes: QuoteRow[]
  carts: CartRow[]
}) {
  const router = useRouter()
  const [pending, setPending] = useState<Pending>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [viewCart, setViewCart] = useState<CartRow | null>(null)

  async function call(url: string, init: RequestInit, id: string, success: string) {
    setBusyId(id)
    try {
      const res = await fetch(url, init)
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Request failed")
      toast.success(success)
      router.refresh()
      return true
    } catch (err: any) {
      toast.error(err.message)
      return false
    } finally {
      setBusyId(null)
    }
  }

  const copyLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/order/draft/${id}`)
      toast.success("Customer link copied")
    } catch {
      toast.error("Couldn't copy the link")
    }
  }

  async function confirmPending() {
    if (!pending) return
    const p = pending
    const ok =
      p.kind === "convert"
        ? await call(`/api/admin/orders/${p.row.id}/draft-to-order`, { method: "POST" }, p.row.id, `Order #${p.row.orderNumber} confirmed — stock deducted.`)
        : await call(`/api/admin/draft-orders/${p.row.id}`, { method: "DELETE" }, p.row.id, "Saved cart deleted.")
    if (ok) setPending(null)
  }

  const cancelCart = (cart: CartRow) =>
    call(
      `/api/admin/draft-orders/${cart.id}`,
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "CANCELLED" }) },
      cart.id,
      "Saved cart cancelled."
    )

  return (
    <>
      {tab === "quotes" ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead className="hidden md:table-cell">Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead className="hidden md:table-cell">Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {quotes.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No draft quotes. Save a manual order as a draft to create one.
                </TableCell>
              </TableRow>
            )}
            {quotes.map((q) => (
              <TableRow key={q.id}>
                <TableCell className="font-mono font-medium">
                  #{q.orderNumber}
                  <p className="md:hidden font-sans text-[11px] font-normal text-muted-foreground">{q.itemCount} item{q.itemCount === 1 ? "" : "s"} · {fmtDate(q.createdAt)}</p>
                </TableCell>
                <TableCell className="max-w-[140px] sm:max-w-none">
                  <p className="font-medium truncate">{q.customer}</p>
                  <p className="text-xs text-muted-foreground truncate">{q.phone}{q.email ? ` · ${q.email}` : ""}</p>
                </TableCell>
                <TableCell className="hidden md:table-cell">{q.itemCount}</TableCell>
                <TableCell className="font-medium">৳{q.total.toLocaleString()}</TableCell>
                <TableCell className="hidden md:table-cell text-muted-foreground">{fmtDate(q.createdAt)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => copyLink(q.id)} title="Copy customer confirmation link">
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Link href={`/admin/orders/${q.id}`} title="Open order">
                      <Button variant="ghost" size="icon"><ExternalLink className="h-4 w-4" /></Button>
                    </Link>
                    <Button size="sm" className="gap-1" disabled={busyId === q.id} onClick={() => setPending({ kind: "convert", row: q })}>
                      {busyId === q.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
                      Convert
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead className="hidden md:table-cell">Items</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden md:table-cell">Expires</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {carts.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No saved carts.
                </TableCell>
              </TableRow>
            )}
            {carts.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="max-w-[140px] sm:max-w-none">
                  <p className="font-medium truncate">{c.customer}</p>
                  {c.email && c.email !== c.customer && <p className="text-xs text-muted-foreground truncate">{c.email}</p>}
                  <button className="md:hidden mt-0.5 text-xs text-bindu-navy underline underline-offset-4" onClick={() => setViewCart(c)}>
                    {c.items.length} item{c.items.length === 1 ? "" : "s"}
                  </button>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <button className="text-sm text-bindu-navy underline underline-offset-4 hover:text-bindu-orange" onClick={() => setViewCart(c)}>
                    {c.items.length} item{c.items.length === 1 ? "" : "s"}
                  </button>
                </TableCell>
                <TableCell className="font-medium">৳{c.total.toLocaleString()}</TableCell>
                <TableCell><CartStatus cart={c} /></TableCell>
                <TableCell className="hidden md:table-cell text-muted-foreground">{c.expiresAt ? fmtDate(c.expiresAt) : "—"}</TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    {c.status === "OPEN" && (
                      <Button variant="ghost" size="sm" className="gap-1" disabled={busyId === c.id} onClick={() => cancelCart(c)}>
                        <XCircle className="h-4 w-4" /> Cancel
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" disabled={busyId === c.id} onClick={() => setPending({ kind: "delete", row: c })} title="Delete">
                      <Trash2 className="h-4 w-4 text-bindu-red" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={!!pending} onOpenChange={(v) => { if (!v && !busyId) setPending(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{pending?.kind === "convert" ? `Convert #${pending.row.orderNumber} to an order?` : "Delete this saved cart?"}</DialogTitle>
            <DialogDescription>
              {pending?.kind === "convert"
                ? "The quote becomes a pending order and its items are deducted from stock now. Use this when the customer has agreed to the quote."
                : "This permanently removes the saved cart. It can't be undone."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)} disabled={!!busyId}>Cancel</Button>
            <Button variant={pending?.kind === "delete" ? "destructive" : "default"} onClick={confirmPending} disabled={!!busyId}>
              {busyId ? "Working…" : pending?.kind === "convert" ? "Convert to order" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewCart} onOpenChange={(v) => { if (!v) setViewCart(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Saved cart · {viewCart?.customer}</DialogTitle>
            <DialogDescription>Created {viewCart ? fmtDate(viewCart.createdAt) : ""}</DialogDescription>
          </DialogHeader>
          <ul className="text-sm divide-y border rounded-md">
            {viewCart?.items.map((i, idx) => (
              <li key={idx} className="flex justify-between px-3 py-2">
                <span>{i.name}</span>
                <span className="text-muted-foreground">× {i.quantity}</span>
              </li>
            ))}
            {viewCart && viewCart.items.length === 0 && <li className="px-3 py-2 text-muted-foreground">No readable items.</li>}
          </ul>
          <div className="text-sm space-y-1">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>৳{viewCart?.subtotal.toLocaleString()}</span></div>
            {!!viewCart?.discount && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span>-৳{viewCart.discount.toLocaleString()}</span></div>}
            <div className="flex justify-between font-semibold"><span>Total</span><span>৳{viewCart?.total.toLocaleString()}</span></div>
            {viewCart?.note && <p className="pt-2 text-muted-foreground">Note: {viewCart.note}</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
