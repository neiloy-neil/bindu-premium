"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loader2, PackageMinus } from "lucide-react"

type Item = { id: string; productName: string; size: string; color: string; quantity: number; deliveredQuantity?: number | null }

export default function PartialDeliveryPanel({
  orderId,
  items,
  partialSettledAt,
  partialCollectedAmount,
  hasConsignment,
}: {
  orderId: string
  items: Item[]
  partialSettledAt?: string | null
  partialCollectedAmount?: number | string | null
  hasConsignment: boolean
}) {
  const router = useRouter()
  const settled = !!partialSettledAt
  const [qty, setQty] = useState<Record<string, number>>(() =>
    Object.fromEntries(items.map((i) => [i.id, settled ? (i.deliveredQuantity ?? i.quantity) : i.quantity]))
  )
  const [collected, setCollected] = useState(partialCollectedAmount != null ? String(partialCollectedAmount) : "")
  const [busy, setBusy] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)

  async function call(action: string, extra: Record<string, unknown> = {}) {
    setBusy(action)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/partial-settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Request failed")
      return data
    } catch (e: any) {
      toast.error(e.message)
      return null
    } finally {
      setBusy(null)
    }
  }

  function applyMatch(m: any) {
    if (m?.status === "unique") {
      setQty((q) => ({ ...q, ...m.delivered }))
      setHint(`Matched one set of items${m.shippingCharged ? "" : " (delivery charge not collected)"}. Review and settle.`)
    } else if (m?.status === "ambiguous") {
      setHint(`${m.count} different item sets fit that amount. Set the quantities by hand.`)
    } else {
      setHint("No set of items matches that amount. Set the quantities by hand.")
    }
  }

  async function lookup() {
    const data = await call("lookup")
    if (!data) return
    if (!data.found) return setHint(data.message)
    setCollected(String(data.collected))
    applyMatch(data.match)
  }

  async function matchAmount() {
    const data = await call("match", { collected: Number(collected) })
    if (data) applyMatch(data.match)
  }

  async function settle() {
    const delivered = Object.values(qty).reduce((s, n) => s + n, 0)
    if (delivered === 0) return toast.error("Nothing delivered — cancel or return the order instead.")
    if (!confirm("Settle this partial delivery? Undelivered units go back to stock and the customer is emailed.")) return
    const data = await call("settle", { delivered: qty, collected })
    if (data?.ok) {
      toast.success(`Settled — ${data.restocked} unit${data.restocked === 1 ? "" : "s"} returned to stock`)
      router.refresh()
    }
  }

  return (
    <div className="bg-white border border-teal-200 rounded-2xl shadow-sm p-4 sm:p-5 space-y-3">
      <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">
        <PackageMinus className="h-4 w-4" /> Partial delivery
      </h2>
      <p className="text-xs text-bindu-text-muted">
        {settled
          ? "Settled. You can correct the quantities and re-settle; stock is adjusted by the difference only."
          : "Steadfast delivered only part of this parcel. Record what the customer kept; the rest goes back to stock."}
      </p>

      <div className="space-y-2">
        {items.map((i) => (
          <div key={i.id} className="flex items-center justify-between gap-2 text-xs">
            <span className="min-w-0 truncate">
              {i.productName} <span className="text-bindu-text-muted">({i.size}{i.color ? ` / ${i.color}` : ""})</span>
            </span>
            <span className="flex items-center gap-1 shrink-0">
              <input
                type="number"
                min={0}
                max={i.quantity}
                value={qty[i.id] ?? 0}
                onChange={(e) => setQty((q) => ({ ...q, [i.id]: Math.max(0, Math.min(i.quantity, Number(e.target.value) || 0)) }))}
                className="h-8 w-14 rounded-lg border border-bindu-border-grey px-2 text-center"
                aria-label={`Delivered quantity of ${i.productName}`}
              />
              <span className="text-bindu-text-muted">/ {i.quantity}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="number"
          min={0}
          value={collected}
          onChange={(e) => setCollected(e.target.value)}
          placeholder="Cash collected (৳)"
          className="h-9 flex-1 min-w-0 rounded-lg border border-bindu-border-grey px-3 text-xs"
        />
        <button
          type="button"
          onClick={matchAmount}
          disabled={!!busy || collected === ""}
          className="h-9 px-3 rounded-lg border border-bindu-border-grey text-xs font-semibold hover:bg-bindu-light-grey disabled:opacity-50"
        >
          {busy === "match" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Match items"}
        </button>
      </div>

      {hasConsignment && (
        <button
          type="button"
          onClick={lookup}
          disabled={!!busy}
          className="w-full h-9 rounded-lg border border-teal-300 text-teal-800 text-xs font-semibold hover:bg-teal-50 disabled:opacity-50"
        >
          {busy === "lookup" ? <Loader2 className="h-3.5 w-3.5 animate-spin mx-auto" /> : "Look up from Steadfast"}
        </button>
      )}

      {hint && <p className="text-xs text-teal-800 bg-teal-50 border border-teal-200 rounded-lg p-2">{hint}</p>}

      <button
        type="button"
        onClick={settle}
        disabled={!!busy}
        className="w-full h-10 rounded-lg bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
      >
        {busy === "settle" ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : settled ? "Re-settle" : "Settle partial delivery"}
      </button>
    </div>
  )
}
