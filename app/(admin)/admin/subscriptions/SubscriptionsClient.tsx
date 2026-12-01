"use client"

import { useState } from "react"
import { Ban, Pause, Play } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export type SubscriptionRow = {
  id: string
  customerName: string | null
  customerEmail: string | null
  planName: string
  productName: string | null
  intervalDays: number
  discountPct: number
  quantity: number
  paymentMethod: string
  status: string
  nextOrderAt: string
}

const STATUSES = ["ACTIVE", "PAUSED", "CANCELLED", "EXPIRED"] as const

const STATUS_STYLE: Record<string, string> = {
  ACTIVE: "bg-bindu-success/15 text-bindu-success border-bindu-success/30",
  PAUSED: "bg-bindu-orange/15 text-bindu-orange border-bindu-orange/30",
  CANCELLED: "bg-bindu-error/15 text-bindu-error border-bindu-error/30",
  EXPIRED: "bg-muted text-muted-foreground border-border",
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

export default function SubscriptionsClient({ data }: { data: SubscriptionRow[] }) {
  const [subs, setSubs] = useState(data)
  const [filter, setFilter] = useState<string>("ALL")
  const [cancelTarget, setCancelTarget] = useState<SubscriptionRow | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const counts = STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = subs.filter((x) => x.status === s).length
    return acc
  }, {})

  const visible = filter === "ALL" ? subs : subs.filter((s) => s.status === filter)

  async function setStatus(sub: SubscriptionRow, status: string) {
    setBusyId(sub.id)
    try {
      const res = await fetch(`/api/admin/subscriptions/${sub.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) throw new Error("Update failed")
      setSubs((prev) => prev.map((s) => (s.id === sub.id ? { ...s, status } : s)))
      toast.success(`Subscription ${status.toLowerCase()}.`)
      setCancelTarget(null)
    } catch {
      toast.error("Could not update the subscription.")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {STATUSES.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(filter === s ? "ALL" : s)}
            aria-pressed={filter === s}
            className={`rounded-xl border p-4 text-left transition-colors ${
              filter === s ? "border-bindu-orange bg-bindu-orange/5" : "bg-card hover:border-bindu-navy/40"
            }`}
          >
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{s}</p>
            <p className="text-2xl font-bold text-bindu-navy mt-1">{counts[s] ?? 0}</p>
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table className="max-md:[&_:is(th,td):nth-child(3)]:hidden max-md:[&_:is(th,td):nth-child(4)]:hidden max-md:[&_:is(th,td):nth-child(5)]:hidden">
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Plan / Product</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Next order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                    No subscriptions found.
                  </TableCell>
                </TableRow>
              )}
              {visible.map((sub) => (
                <TableRow key={sub.id}>
                  <TableCell>
                    <p className="font-medium">{sub.customerName || sub.customerEmail || "Unknown customer"}</p>
                    {sub.customerName && sub.customerEmail && <p className="text-xs text-muted-foreground">{sub.customerEmail}</p>}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{sub.planName}</p>
                    {sub.productName && <p className="text-xs text-muted-foreground">{sub.productName}</p>}
                  </TableCell>
                  <TableCell className="text-sm">
                    Every {sub.intervalDays} days
                    {sub.discountPct > 0 && <span className="block text-xs text-bindu-success">{sub.discountPct}% off</span>}
                  </TableCell>
                  <TableCell>{sub.quantity}</TableCell>
                  <TableCell className="text-sm">{sub.paymentMethod}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(sub.nextOrderAt)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_STYLE[sub.status] ?? STATUS_STYLE.EXPIRED}>
                      {sub.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {sub.status === "ACTIVE" && (
                      <Button variant="ghost" size="icon" disabled={busyId === sub.id} onClick={() => setStatus(sub, "PAUSED")} title="Pause" aria-label="Pause subscription">
                        <Pause className="h-4 w-4" />
                      </Button>
                    )}
                    {sub.status === "PAUSED" && (
                      <Button variant="ghost" size="icon" disabled={busyId === sub.id} onClick={() => setStatus(sub, "ACTIVE")} title="Resume" aria-label="Resume subscription">
                        <Play className="h-4 w-4" />
                      </Button>
                    )}
                    {(sub.status === "ACTIVE" || sub.status === "PAUSED") && (
                      <Button variant="ghost" size="icon" disabled={busyId === sub.id} onClick={() => setCancelTarget(sub)} title="Cancel" aria-label="Cancel subscription">
                        <Ban className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!cancelTarget} onOpenChange={(v) => { if (!v && !busyId) setCancelTarget(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this subscription?</DialogTitle>
            <DialogDescription>
              {cancelTarget?.customerName || cancelTarget?.customerEmail || "This customer"} will not receive any further recurring orders for {cancelTarget?.planName}.
              A cancelled subscription cannot be resumed from this screen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={!!busyId}>Keep subscription</Button>
            <Button variant="destructive" onClick={() => cancelTarget && setStatus(cancelTarget, "CANCELLED")} disabled={!!busyId}>
              {busyId ? "Cancelling…" : "Cancel subscription"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
