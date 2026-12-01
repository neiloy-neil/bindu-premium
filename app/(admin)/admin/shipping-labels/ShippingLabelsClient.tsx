"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Loader2, Truck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export type LabelRow = {
  id: string
  courier: string
  consignmentId: string | null
  trackingCode: string | null
  status: string
  createdAt: string
  orderNumber: string | null
  recipient: string | null
}

export type PendingOrderRow = {
  id: string
  orderNumber: string
  recipient: string
  phone: string
  district: string
  cod: number | null
}

const STATUSES = ["PENDING", "SUBMITTED", "PICKED_UP", "IN_TRANSIT", "DELIVERED", "FAILED"] as const
const COURIERS = [
  { value: "STEADFAST", label: "Steadfast (auto-submit)" },
  { value: "PATHAO", label: "Pathao (add tracking manually)" },
]

const selectClass =
  "h-9 rounded-md border border-bindu-border-grey bg-white px-2 text-sm text-bindu-navy outline-none focus:border-bindu-orange focus:ring-2 focus:ring-bindu-orange/30"

function StatusBadge({ status }: { status: string }) {
  if (status === "DELIVERED") return <Badge variant="outline" className="border-bindu-success text-bindu-success">Delivered</Badge>
  if (status === "FAILED") return <Badge variant="destructive">Failed</Badge>
  if (status === "PENDING") return <Badge variant="secondary">Pending</Badge>
  return <Badge>{status.replace("_", " ")}</Badge>
}

export default function ShippingLabelsClient({
  tab,
  labels,
  pendingOrders,
}: {
  tab: "labels" | "create"
  labels: LabelRow[]
  pendingOrders: PendingOrderRow[]
}) {
  const router = useRouter()
  const [creating, setCreating] = useState<string | null>(null)
  const [courier, setCourier] = useState<Record<string, string>>({})
  const [tracking, setTracking] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)

  async function createLabel(orderId: string) {
    setCreating(orderId)
    try {
      const res = await fetch("/api/admin/shipping-labels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, courier: courier[orderId] || "STEADFAST" }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Failed to create label")
      toast.success(data.consignmentId ? `Label created — consignment ${data.consignmentId}` : "Label created and waiting for tracking details")
      router.push("/admin/shipping-labels")
      router.refresh()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setCreating(null)
    }
  }

  async function patchLabel(id: string, body: Record<string, string>, success: string) {
    setSavingId(id)
    try {
      const res = await fetch(`/api/admin/shipping-labels/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Update failed")
      toast.success(success)
      router.refresh()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSavingId(null)
    }
  }

  if (tab === "create") {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Recipient</TableHead>
            <TableHead className="hidden sm:table-cell">COD</TableHead>
            <TableHead>Courier</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pendingOrders.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                No confirmed or packed orders are waiting for a label.
              </TableCell>
            </TableRow>
          )}
          {pendingOrders.map((o) => (
            <TableRow key={o.id}>
              <TableCell className="font-mono font-medium">#{o.orderNumber}</TableCell>
              <TableCell className="max-w-[150px] sm:max-w-none">
                <p className="font-medium truncate">{o.recipient}</p>
                <p className="text-xs text-muted-foreground truncate">{o.phone} · {o.district}</p>
                <p className="sm:hidden text-xs font-medium">{o.cod !== null ? `COD ৳${o.cod.toLocaleString()}` : "Prepaid"}</p>
              </TableCell>
              <TableCell className="hidden sm:table-cell">{o.cod !== null ? <span className="font-medium">৳{o.cod.toLocaleString()}</span> : <span className="text-xs text-muted-foreground">Prepaid</span>}</TableCell>
              <TableCell>
                <select
                  className={`${selectClass} max-w-[130px] sm:max-w-none`}
                  value={courier[o.id] || "STEADFAST"}
                  onChange={(e) => setCourier((c) => ({ ...c, [o.id]: e.target.value }))}
                  aria-label={`Courier for order ${o.orderNumber}`}
                >
                  {COURIERS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </TableCell>
              <TableCell className="text-right">
                <Button size="sm" disabled={creating === o.id} onClick={() => createLabel(o.id)} className="gap-1">
                  {creating === o.id && <Loader2 className="h-4 w-4 animate-spin" />}
                  {creating === o.id ? "Creating…" : "Create label"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead className="hidden sm:table-cell">Courier</TableHead>
          <TableHead className="hidden md:table-cell">Consignment</TableHead>
          <TableHead>Tracking code</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden md:table-cell">Created</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {labels.length === 0 && (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
              No labels yet. Use the Create label tab for a confirmed order.
            </TableCell>
          </TableRow>
        )}
        {labels.map((l) => {
          const draft = tracking[l.id] ?? ""
          return (
            <TableRow key={l.id}>
              <TableCell className="max-w-[120px] sm:max-w-none">
                <p className="font-mono font-medium">{l.orderNumber ? `#${l.orderNumber}` : "—"}</p>
                {l.recipient && <p className="text-xs text-muted-foreground truncate">{l.recipient}</p>}
                <p className="sm:hidden text-[11px] text-muted-foreground">{l.courier}{l.consignmentId ? ` · ${l.consignmentId}` : ""}</p>
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-muted-foreground" /> {l.courier}
                </span>
              </TableCell>
              <TableCell className="hidden md:table-cell font-mono text-xs text-muted-foreground">{l.consignmentId || "—"}</TableCell>
              <TableCell>
                {l.trackingCode ? (
                  <span className="font-mono text-xs">{l.trackingCode}</span>
                ) : (
                  <form
                    className="flex items-center gap-1"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (draft.trim()) patchLabel(l.id, { trackingCode: draft.trim(), status: "IN_TRANSIT" }, "Tracking saved")
                    }}
                  >
                    <Input
                      value={draft}
                      onChange={(e) => setTracking((t) => ({ ...t, [l.id]: e.target.value }))}
                      placeholder="Enter tracking…"
                      className="h-9 sm:h-8 w-28 sm:w-36 text-xs"
                      aria-label="Tracking code"
                    />
                    <Button type="submit" size="icon" variant="ghost" disabled={!draft.trim() || savingId === l.id} title="Save tracking code">
                      {savingId === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    </Button>
                  </form>
                )}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={l.status} />
                  <select
                    className={`${selectClass} h-8 text-xs`}
                    value={l.status}
                    disabled={savingId === l.id}
                    onChange={(e) => patchLabel(l.id, { status: e.target.value }, "Status updated")}
                    aria-label="Change status"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace("_", " ")}</option>
                    ))}
                  </select>
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                {new Date(l.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
