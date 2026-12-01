"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { Check, Loader2, Search, Wallet, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export type PayoutRow = {
  id: string
  amount: number
  method: string
  accountDetails: string
  status: string
  transactionId: string | null
  adminNote: string | null
  createdAt: string
  processedAt: string | null
  affiliate: {
    id: string
    name: string
    email: string
    phone: string | null
    shopName: string | null
    partnerType: string
    code: string
    walletBalance: number
  }
}

const statusStyle: Record<string, string> = {
  PAID: "bg-bindu-success/10 text-bindu-success border-bindu-success/30",
  APPROVED: "bg-bindu-success/10 text-bindu-success border-bindu-success/30",
  REJECTED: "bg-bindu-error/10 text-bindu-error border-bindu-error/30",
  PENDING: "bg-bindu-orange/10 text-bindu-orange border-bindu-orange/40",
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })

export default function PayoutsClient({ data, currentSearch }: { data: PayoutRow[]; currentSearch: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [search, setSearch] = useState(currentSearch)
  const [payTarget, setPayTarget] = useState<PayoutRow | null>(null)
  const [rejectTarget, setRejectTarget] = useState<PayoutRow | null>(null)
  const [transactionId, setTransactionId] = useState("")
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)

  function submitSearch(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams(searchParams.toString())
    if (search.trim()) params.set("search", search.trim())
    else params.delete("search")
    params.delete("page")
    router.push(`/admin/payouts${params.toString() ? `?${params.toString()}` : ""}`, { scroll: false })
  }

  function closeDialogs() {
    setPayTarget(null)
    setRejectTarget(null)
    setTransactionId("")
    setNote("")
  }

  async function update(id: string, body: Record<string, string>, success: string) {
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/payouts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || "Failed to update payout")
      toast.success(success)
      closeDialogs()
      router.refresh()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const canPay = !!payTarget && transactionId.trim().length > 0 && !busy

  return (
    <>
      <form onSubmit={submitSearch} className="relative p-4 border-b">
        <Search className="w-4 h-4 absolute left-7 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          placeholder="Search partner, shop, phone, account or transaction ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 max-w-md"
          aria-label="Search payouts"
        />
      </form>

      <Table className="max-md:[&_:is(th,td):nth-child(3)]:hidden max-md:[&_:is(th,td):nth-child(4)]:hidden max-md:[&_:is(th,td):nth-child(6)]:hidden">
        <TableHeader>
          <TableRow>
            <TableHead>Partner</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Method</TableHead>
            <TableHead>Account</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Transaction ID</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                <Wallet className="h-8 w-8 mx-auto mb-2 opacity-30" aria-hidden="true" />
                No payout requests found.
              </TableCell>
            </TableRow>
          )}
          {data.map((p) => (
            <TableRow key={p.id}>
              <TableCell>
                <span className="font-medium block">{p.affiliate.shopName || p.affiliate.name}</span>
                <span className="text-xs text-muted-foreground">
                  {p.affiliate.name} · {p.affiliate.email}
                </span>
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground block">{p.affiliate.partnerType}</span>
              </TableCell>
              <TableCell className="font-mono font-bold">৳{p.amount.toLocaleString()}</TableCell>
              <TableCell>{p.method.replace("_", " ")}</TableCell>
              <TableCell className="font-mono text-xs">{p.accountDetails}</TableCell>
              <TableCell>
                <Badge variant="outline" className={statusStyle[p.status] || ""}>
                  {p.status}
                </Badge>
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">{p.transactionId || "—"}</TableCell>
              <TableCell className="text-right">
                {p.status === "PENDING" ? (
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <Button size="sm" onClick={() => setPayTarget(p)} className="gap-1">
                      <Check className="h-3.5 w-3.5" /> Mark paid
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setRejectTarget(p)} title="Reject request" aria-label="Reject request">
                      <X className="h-4 w-4 text-bindu-error" />
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">{p.processedAt ? fmtDate(p.processedAt) : fmtDate(p.createdAt)}</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={!!payTarget} onOpenChange={(o) => { if (!o && !busy) closeDialogs() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark payout as paid?</DialogTitle>
            <DialogDescription>
              This only records the payment. Send the money from your bKash, Nagad or bank account first. The system does not transfer
              money for you, and a paid payout cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {payTarget && (
            <div className="space-y-4 text-sm">
              <dl className="rounded-md border bg-muted/30 p-3 space-y-1.5">
                <div className="flex flex-wrap justify-between gap-4">
                  <dt className="text-muted-foreground">Partner</dt>
                  <dd className="font-medium text-right">{payTarget.affiliate.shopName || payTarget.affiliate.name}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-4">
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd className="font-mono font-bold">৳{payTarget.amount.toLocaleString()}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-4">
                  <dt className="text-muted-foreground">Method</dt>
                  <dd>{payTarget.method.replace("_", " ")}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-4">
                  <dt className="text-muted-foreground">Send to</dt>
                  <dd className="font-mono">{payTarget.accountDetails}</dd>
                </div>
              </dl>

              <div className="space-y-1.5">
                <label htmlFor="pay-trx" className="text-xs font-semibold">
                  Transaction reference (required)
                </label>
                <Input id="pay-trx" value={transactionId} onChange={(e) => setTransactionId(e.target.value)} placeholder="e.g. bKash TrxID 9J38FKL2" className="font-mono" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="pay-note" className="text-xs font-semibold">
                  Internal note (optional)
                </label>
                <Input id="pay-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Sent via agent counter" />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={closeDialogs} disabled={busy}>
              Cancel
            </Button>
            <Button
              disabled={!canPay}
              onClick={() => payTarget && update(payTarget.id, { status: "PAID", transactionId: transactionId.trim(), adminNote: note.trim() }, "Payout marked as paid.")}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm payment recorded"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejectTarget} onOpenChange={(o) => { if (!o && !busy) closeDialogs() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject payout request?</DialogTitle>
            <DialogDescription>
              {rejectTarget && (
                <>
                  ৳{rejectTarget.amount.toLocaleString()} will be returned to {rejectTarget.affiliate.shopName || rejectTarget.affiliate.name}&apos;s wallet.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <label htmlFor="reject-note" className="text-xs font-semibold">
              Reason (shown to admins)
            </label>
            <Input id="reject-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Account number does not match" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialogs} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => rejectTarget && update(rejectTarget.id, { status: "REJECTED", adminNote: note.trim() || "Rejected by administrator" }, "Payout rejected and balance returned to the wallet.")}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Reject and refund wallet"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
