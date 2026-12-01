"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useTransition } from "react"
import { Search, X, Truck, CreditCard, Loader2, ArrowLeftRight } from "lucide-react"
import { cn } from "@/lib/utils"

const STATUS_PILLS = [
  { value: "", label: "All orders" },
  { value: "PENDING", label: "Pending", alert: true },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PACKED", label: "Packed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "RETURNED", label: "Returned" },
  { value: "DRAFT", label: "Drafts" },
]

const selectWrap = "flex items-center gap-1.5 bg-bindu-light-grey border border-bindu-border-grey rounded-xl px-2.5 py-1"
const selectClass = "bg-transparent text-xs font-semibold text-bindu-navy focus:outline-none cursor-pointer disabled:opacity-50"

export default function OrdersFilters({
  currentSearch,
  currentStatus,
  currentPayment,
  currentCourier,
  currentType,
  statusCounts = {},
}: {
  currentSearch: string
  currentStatus: string
  currentPayment: string
  currentCourier?: string
  currentType?: string
  statusCounts?: Record<string, number>
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) params.set(key, value)
      else params.delete(key)
      params.delete("page")
      startTransition(() => {
        router.push(`/admin/orders?${params.toString()}`, { scroll: false })
      })
    },
    [router, searchParams]
  )

  const clearAll = () => startTransition(() => router.push("/admin/orders", { scroll: false }))
  const hasActive = Boolean(currentSearch || currentStatus || currentPayment || currentCourier || currentType)

  return (
    <div className="p-4 border-b border-bindu-border-grey bg-white space-y-3.5 relative">
      {isPending && (
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-bindu-orange/20 overflow-hidden">
          <div className="h-full bg-bindu-orange animate-pulse w-full" />
        </div>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {STATUS_PILLS.map((pill) => {
          const isActive = currentStatus === pill.value
          const count = pill.value === "" ? statusCounts.ALL : statusCounts[pill.value]
          return (
            <button
              key={pill.value}
              disabled={isPending}
              onClick={() => update("status", pill.value)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-all text-xs cursor-pointer",
                isActive
                  ? "bg-bindu-navy text-white font-semibold"
                  : "text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey bg-white border border-bindu-border-grey disabled:opacity-60"
              )}
            >
              <span>{pill.label}</span>
              {count !== undefined && count > 0 && (
                <span
                  className={cn(
                    "text-[10px] font-mono px-1.5 rounded-full font-bold",
                    isActive
                      ? "bg-white/15 text-white"
                      : pill.alert
                        ? "bg-bindu-orange/15 text-bindu-orange"
                        : "bg-bindu-light-grey text-bindu-text-muted"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[260px] max-w-md">
          {isPending ? (
            <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-bindu-orange animate-spin" />
          ) : (
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-bindu-text-muted pointer-events-none" />
          )}
          <input
            type="search"
            defaultValue={currentSearch}
            placeholder="Search order #, customer, phone, area…"
            onChange={(e) => {
              const v = e.target.value
              clearTimeout((window as any)._orderSearchTimer)
              ;(window as any)._orderSearchTimer = setTimeout(() => update("search", v), 300)
            }}
            className="flex h-9 w-full rounded-xl border border-bindu-border-grey bg-bindu-light-grey pl-9 pr-3 py-1 text-xs text-bindu-navy placeholder:text-bindu-text-muted focus:outline-none focus:ring-1 focus:ring-bindu-orange"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className={selectWrap}>
            <CreditCard className="w-3.5 h-3.5 text-bindu-text-muted" />
            <select value={currentPayment || ""} disabled={isPending} onChange={(e) => update("paymentMethod", e.target.value)} className={selectClass}>
              <option value="">All payments</option>
              <option value="COD">Cash on delivery</option>
              <option value="BKASH">bKash</option>
              <option value="NAGAD">Nagad</option>
              <option value="SSLCOMMERZ">SSLCommerz</option>
              <option value="UDDOKTAPAY">UddoktaPay</option>
            </select>
          </div>

          <div className={selectWrap}>
            <Truck className="w-3.5 h-3.5 text-bindu-text-muted" />
            <select value={currentCourier || ""} disabled={isPending} onChange={(e) => update("courier", e.target.value)} className={selectClass}>
              <option value="">All couriers</option>
              <option value="STEADFAST">Steadfast</option>
              <option value="PATHAO">Pathao</option>
              <option value="SELF">Self delivery</option>
            </select>
          </div>

          <div className={selectWrap}>
            <ArrowLeftRight className="w-3.5 h-3.5 text-bindu-text-muted" />
            <select value={currentType || ""} disabled={isPending} onChange={(e) => update("type", e.target.value)} className={selectClass}>
              <option value="">All order types</option>
              <option value="exchange">Exchanges only</option>
              <option value="awaiting-return">Exchanges awaiting returned item</option>
              <option value="refund-owed">Exchanges with refund owed</option>
            </select>
          </div>

          {hasActive && (
            <button
              onClick={clearAll}
              disabled={isPending}
              className="flex items-center gap-1 h-8 px-2.5 rounded-xl border border-bindu-border-grey bg-white text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey transition-all text-xs font-medium cursor-pointer disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
