"use client"

import { useCallback, useState } from "react"
import { Loader2, RefreshCw, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import FraudReport from "@/components/admin/FraudReport"
import type { CustomerRisk } from "@/lib/customerRisk"
import { cn } from "@/lib/utils"

export type FraudResult = { risk: CustomerRisk; networkConfigured: boolean }

const DOT: Record<string, string> = {
  LOW: "bg-bindu-success",
  MEDIUM: "bg-bindu-orange",
  HIGH: "bg-bindu-red",
  NEW: "bg-bindu-text-muted",
}

export async function fetchFraud(phone: string, fresh = false): Promise<FraudResult> {
  const res = await fetch(`/api/admin/fraud-check?phone=${encodeURIComponent(phone)}${fresh ? "&fresh=1" : ""}`)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || "Fraud check failed")
  return { risk: data.risk, networkConfigured: data.networkConfigured }
}

/**
 * One-click fraud check for a phone number. Becomes a coloured risk dot once checked;
 * click again to re-open the full report. Never runs automatically (it calls a paid network API).
 */
export default function FraudCheckButton({
  phone,
  className,
  label,
  onResult,
}: {
  phone: string
  className?: string
  label?: string
  onResult?: (result: FraudResult) => void
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<FraudResult | null>(null)

  const run = useCallback(
    async (fresh: boolean) => {
      if (loading) return
      setLoading(true)
      try {
        const r = await fetchFraud(phone, fresh)
        setResult(r)
        onResult?.(r)
      } catch (err: any) {
        toast.error(err.message || "Fraud check failed")
        setOpen(false)
      } finally {
        setLoading(false)
      }
    },
    [phone, loading, onResult]
  )

  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    setOpen(true)
    if (!result) void run(false)
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        title="Check fraud risk"
        aria-label={`Check fraud risk for ${phone}`}
        className={cn(
          "inline-flex items-center gap-1 rounded-md border border-bindu-border-grey bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-bindu-text-muted transition-colors hover:border-bindu-navy hover:text-bindu-navy disabled:opacity-60",
          className
        )}
      >
        {loading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : result ? (
          <span className={cn("h-2 w-2 rounded-full", DOT[result.risk.riskLevel] || DOT.NEW)} />
        ) : (
          <ShieldCheck className="h-3 w-3" />
        )}
        {label ?? (result ? result.risk.riskLevel : "Check")}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>Fraud &amp; delivery check</DialogTitle>
            <DialogDescription className="font-mono">{phone}</DialogDescription>
          </DialogHeader>
          {result ? (
            <>
              <FraudReport risk={result.risk} networkConfigured={result.networkConfigured} />
              <button
                type="button"
                onClick={() => run(true)}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-bindu-border-grey px-3 py-2 text-xs font-semibold text-bindu-navy hover:bg-bindu-light-grey disabled:opacity-60"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                {loading ? "Checking live…" : "Re-check live"}
              </button>
            </>
          ) : (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-bindu-text-muted">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking couriers…
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
