"use client"

import Link from "next/link"
import { AlertTriangle, CheckCircle2, ShieldAlert, Info, KeyRound } from "lucide-react"
import { cn } from "@/lib/utils"
import type { CustomerRisk } from "@/lib/customerRisk"

const LEVEL_STYLE: Record<string, { box: string; label: string; icon: typeof CheckCircle2 }> = {
  LOW: { box: "bg-bindu-success/10 border-bindu-success/30 text-bindu-success", label: "Safe to dispatch", icon: CheckCircle2 },
  MEDIUM: { box: "bg-bindu-orange/10 border-bindu-orange/30 text-bindu-orange", label: "Confirm by phone first", icon: AlertTriangle },
  HIGH: { box: "bg-bindu-red/10 border-bindu-red/30 text-bindu-red", label: "Verify carefully before dispatch", icon: ShieldAlert },
  NEW: { box: "bg-bindu-light-grey border-bindu-border-grey text-bindu-text-dark", label: "No delivery history", icon: Info },
}

const COURIER_LABEL: Record<string, string> = {
  steadfast: "Steadfast",
  pathao: "Pathao",
  redx: "RedX",
  carrybee: "CarryBee",
  paperfly: "Paperfly",
}

const sectionClass = "rounded-lg border border-bindu-border-grey bg-white p-4"
const sectionTitle = "text-[11px] font-bold uppercase tracking-wider text-bindu-text-muted"

/** Unified verdict: store history + Steadfast + multi-courier network. Shared by the order page, drawer and Fraud Checker. */
export default function FraudReport({
  risk,
  networkConfigured = true,
  compact = false,
}: {
  risk: CustomerRisk
  networkConfigured?: boolean
  compact?: boolean
}) {
  const style = LEVEL_STYLE[risk.riskLevel] || LEVEL_STYLE.NEW
  const Icon = style.icon
  const net = risk.network
  const sf = risk.steadfast

  return (
    <div className="space-y-3 text-xs">
      <div className={cn("flex items-start gap-3 rounded-lg border p-4", style.box)}>
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm font-bold">
            {risk.riskLevel === "NEW" ? "New / unknown" : `${risk.riskLevel} risk`} · {style.label}
          </p>
          {risk.fraudWarning && <p className="font-medium">{risk.fraudWarning}</p>}
          <p className="font-mono text-[11px] opacity-80">{risk.phone}</p>
        </div>
      </div>

      {net ? (
        <div className={sectionClass}>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <span className={sectionTitle}>Courier network</span>
            <span className="text-bindu-text-muted">
              {net.status || "—"}
              {net.score !== null && (
                <>
                  {" "}· <strong className="text-bindu-navy">{net.score}%</strong> delivered
                </>
              )}
            </span>
          </div>
          <p className="mb-2 text-bindu-text-dark">
            <strong>{net.totalParcel}</strong> parcels ·{" "}
            <span className="font-semibold text-bindu-success">{net.successParcel} delivered</span> ·{" "}
            <span className="font-semibold text-bindu-red">{net.cancelParcel} cancelled/returned</span>
            {net.unresolvedReports > 0 && (
              <>
                {" "}· <span className="font-semibold text-bindu-red">{net.unresolvedReports} fraud report(s)</span>
              </>
            )}
          </p>
          {!compact && net.couriers.length > 0 && (
            <div className="overflow-x-auto rounded-md border border-bindu-border-grey">
              <table className="w-full text-left">
                <thead className="bg-bindu-light-grey text-[10px] uppercase tracking-wider text-bindu-text-muted">
                  <tr>
                    <th className="px-2 py-1.5">Courier</th>
                    <th className="px-2 py-1.5">Total</th>
                    <th className="px-2 py-1.5">Delivered</th>
                    <th className="px-2 py-1.5">Returned</th>
                  </tr>
                </thead>
                <tbody>
                  {net.couriers.map((c) => (
                    <tr key={c.courier} className="border-t border-bindu-border-grey">
                      <td className="px-2 py-1.5 font-medium">{COURIER_LABEL[c.courier] || c.courier}</td>
                      <td className="px-2 py-1.5">{c.total}</td>
                      <td className="px-2 py-1.5 text-bindu-success">{c.success} ({c.deliveredPercentage}%)</td>
                      <td className="px-2 py-1.5 text-bindu-red">{c.cancel} ({c.returnPercentage}%)</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : networkConfigured ? (
        <p className="rounded-lg border border-dashed border-bindu-border-grey p-3 text-bindu-text-muted">
          The courier network lookup returned no data for this number.
        </p>
      ) : (
        <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-bindu-orange/40 bg-bindu-orange/5 p-3 text-bindu-text-dark">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-bindu-orange" aria-hidden="true" />
          <p>
            <strong>Not configured.</strong> Add the fraud API key in{" "}
            <Link href="/admin/settings" className="font-semibold text-bindu-orange underline underline-offset-2">
              Settings → Courier &amp; Fraud Check
            </Link>{" "}
            to include Steadfast, Pathao, RedX, CarryBee and Paperfly delivery history.
          </p>
        </div>
      )}

      {sf && (
        <div className={sectionClass}>
          <span className={sectionTitle}>Steadfast network</span>
          <p className="mt-1 text-bindu-text-dark">
            {sf.deliveryRatio !== null ? (
              <>
                <strong>{sf.deliveryRatio}%</strong> delivered · {sf.cancellationRatio ?? 0}% cancelled · {sf.returnRatio ?? 0}% returned
              </>
            ) : (
              "Not enough history yet"
            )}
            {sf.totalReports > 0 && (
              <span className="font-semibold text-bindu-red">
                {" "}· {sf.totalReports} fraud report(s){sf.fraudCategories.length ? ` (${sf.fraudCategories.join(", ")})` : ""}
              </span>
            )}
          </p>
        </div>
      )}

      <div className={sectionClass}>
        <span className={sectionTitle}>Our store</span>
        <p className="mt-1 text-bindu-text-dark">
          {risk.totalOrders > 0 ? (
            <>
              <strong>{risk.delivered}</strong> delivered of <strong>{risk.totalOrders}</strong> orders
              {risk.returnedOrCancelled > 0 && <> · {risk.returnedOrCancelled} cancelled/returned</>}
            </>
          ) : (
            "No previous orders from this number."
          )}
        </p>
      </div>
    </div>
  )
}
