"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  X, ExternalLink, MessageSquare, Loader2, Package, CreditCard, User, ShieldCheck, ChevronRight, Copy, Edit, Zap, RefreshCw,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import OrderItemsEditorModal from "@/components/admin/OrderItemsEditorModal"
import FraudReport from "@/components/admin/FraudReport"
import { fetchFraud, type FraudResult } from "@/components/admin/FraudCheckButton"

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "CONFIRMED", label: "Confirmed", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "PACKED", label: "Packed", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { value: "SHIPPED", label: "Shipped", cls: "bg-purple-50 text-purple-700 border-purple-200" },
  { value: "DELIVERED", label: "Delivered", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "CANCELLED", label: "Cancelled", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  { value: "RETURNED", label: "Returned", cls: "bg-orange-50 text-orange-700 border-orange-200" },
]

const sectionTitle = "text-xs font-bold uppercase tracking-wider text-bindu-text-muted flex items-center gap-1.5"

export default function OrderQuickDrawer({
  orderId,
  onClose,
  onStatusChange,
}: {
  orderId: string | null
  onClose: () => void
  onStatusChange?: (orderId: string, newStatus: string) => void
}) {
  const [order, setOrder] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [dispatching, setDispatching] = useState(false)
  const [isEditingItems, setIsEditingItems] = useState(false)
  const [fraud, setFraud] = useState<FraudResult | null>(null)
  const [checkingFraud, setCheckingFraud] = useState(false)

  useEffect(() => {
    setFraud(null)
    if (!orderId) {
      setOrder(null)
      return
    }
    let active = true
    setLoading(true)
    fetch(`/api/admin/orders/${orderId}`)
      .then((res) => res.json())
      .then((data) => active && setOrder(data?.error ? null : data))
      .catch(() => active && toast.error("Failed to load order preview"))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [orderId])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && orderId && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [orderId, onClose])

  if (!orderId) return null

  const handleStatusUpdate = async (newStatus: string) => {
    if (!order || updating || order.status === newStatus) return
    setUpdating(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) throw new Error("Status update failed")
      setOrder((prev: any) => ({ ...prev, status: newStatus }))
      toast.success(`Order marked as ${newStatus}`)
      onStatusChange?.(order.id, newStatus)
    } catch (e: any) {
      toast.error(e.message || "Failed to update status")
    } finally {
      setUpdating(false)
    }
  }

  const handleDispatchSteadfast = async () => {
    if (!order || dispatching) return
    setDispatching(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/steadfast`, { method: "POST", headers: { "Content-Type": "application/json" } })
      const data = await res.json()
      if (!res.ok || !data.consignment) throw new Error(data.error || "Failed to dispatch to Steadfast")
      toast.success(`Dispatched to Steadfast — CID ${data.consignment.consignment_id}`)
      setOrder((prev: any) => ({
        ...prev,
        delivery: {
          ...(prev.delivery || {}),
          courier: "STEADFAST",
          consignmentId: String(data.consignment.consignment_id),
          trackingCode: data.consignment.tracking_code,
        },
      }))
    } catch (e: any) {
      toast.error(e.message || "Error dispatching to Steadfast")
    } finally {
      setDispatching(false)
    }
  }

  const runFraudCheck = async () => {
    if (!order?.shippingPhone) return
    setCheckingFraud(true)
    try {
      setFraud(await fetchFraud(order.shippingPhone, true))
    } catch (e: any) {
      toast.error(e.message || "Fraud check failed")
    } finally {
      setCheckingFraud(false)
    }
  }

  const copyPhone = () => {
    if (order?.shippingPhone) {
      navigator.clipboard.writeText(order.shippingPhone)
      toast.success("Phone number copied")
    }
  }

  const canEdit = order && !["SHIPPED", "DELIVERED", "PARTIALLY_DELIVERED", "CANCELLED", "RETURNED"].includes(order.status)

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-bindu-navy/40 backdrop-blur-[2px] animate-in fade-in duration-200">
      <div className="flex-1" onClick={onClose} />

      <div
        className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col border-l border-bindu-border-grey animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Order quick view"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-bindu-border-grey bg-bindu-light-grey">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold text-bindu-navy font-mono">{order ? order.orderNumber : "Loading order…"}</h2>
              {order && (
                <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border", (order.status === "PARTIALLY_DELIVERED" ? "bg-teal-50 text-teal-700 border-teal-200" : STATUS_OPTIONS.find((s) => s.value === order.status)?.cls) || "bg-bindu-light-grey text-bindu-text-muted border-bindu-border-grey")}>
                  {order.status}
                </span>
              )}
            </div>
            {order && (
              <p className="text-xs text-bindu-text-muted mt-0.5">
                Placed {new Date(order.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {order && (
              <Link
                href={`/admin/orders/${order.id}`}
                className="flex items-center gap-1 text-xs font-semibold text-bindu-navy bg-white border border-bindu-border-grey px-2.5 py-1.5 rounded-lg hover:bg-bindu-light-grey transition-all"
              >
                Full details <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            )}
            <button onClick={onClose} className="p-1.5 rounded-lg text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-border-grey transition-colors" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-bindu-text-muted">
            <Loader2 className="w-6 h-6 animate-spin text-bindu-orange" />
            <p className="text-xs">Loading order details…</p>
          </div>
        ) : !order ? (
          <div className="flex-1 flex items-center justify-center text-xs text-bindu-text-muted">Order not found</div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
            <div className="bg-bindu-light-grey border border-bindu-border-grey rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-bindu-navy text-white flex items-center justify-center">
                    <Zap className="w-3.5 h-3.5" />
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-bindu-navy">Courier fulfilment</h4>
                    <p className="text-[11px] text-bindu-text-muted">{order.delivery?.courier || "Steadfast"}</p>
                  </div>
                </div>
                {order.delivery?.consignmentId && (
                  <span className="text-[10.5px] font-mono font-bold bg-white px-2 py-0.5 rounded-md border border-bindu-border-grey text-bindu-navy">
                    CID {order.delivery.consignmentId}
                  </span>
                )}
              </div>
              {!order.delivery?.consignmentId ? (
                <button
                  onClick={handleDispatchSteadfast}
                  disabled={dispatching || ["CANCELLED", "DELIVERED", "PARTIALLY_DELIVERED", "DRAFT"].includes(order.status)}
                  className="w-full h-10 rounded-xl bg-bindu-orange hover:bg-bindu-navy text-white text-xs font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  <Zap className="w-3.5 h-3.5" />
                  {dispatching ? "Booking parcel on Steadfast…" : "Dispatch to Steadfast"}
                </button>
              ) : (
                <div className="flex items-center justify-between pt-1 border-t border-bindu-border-grey text-xs">
                  <div className="flex items-center gap-1.5 text-bindu-navy font-mono">
                    Tracking: <strong>{order.delivery.trackingCode || "N/A"}</strong>
                  </div>
                  {order.delivery.trackingCode && (
                    <a
                      href={String(order.delivery.trackingCode).startsWith("http") ? order.delivery.trackingCode : `https://steadfast.com.bd/t/${order.delivery.trackingCode}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-bindu-orange hover:underline flex items-center gap-1 font-semibold text-[11px]"
                    >
                      Live track <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="bg-bindu-light-grey rounded-2xl p-4 border border-bindu-border-grey">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-bindu-text-muted">Quick update status</span>
                {updating && <Loader2 className="w-3.5 h-3.5 animate-spin text-bindu-text-muted" />}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((st) => (
                  <button
                    key={st.value}
                    disabled={updating || order.status === st.value}
                    onClick={() => handleStatusUpdate(st.value)}
                    className={cn(
                      "text-xs font-medium px-2.5 py-1 rounded-lg border transition-all",
                      order.status === st.value
                        ? "bg-bindu-navy text-white border-bindu-navy font-semibold"
                        : "bg-white text-bindu-text-muted border-bindu-border-grey hover:border-bindu-navy hover:text-bindu-navy"
                    )}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className={sectionTitle}>
                  <ShieldCheck className="w-3.5 h-3.5 text-bindu-orange" /> Fraud &amp; delivery check
                </h3>
                <button
                  type="button"
                  onClick={runFraudCheck}
                  disabled={checkingFraud}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-bindu-orange hover:text-bindu-navy transition disabled:opacity-50"
                >
                  <RefreshCw className={cn("w-3 h-3", checkingFraud && "animate-spin")} />
                  {checkingFraud ? "Checking…" : fraud ? "Re-check" : "Run fraud check"}
                </button>
              </div>
              {fraud ? (
                <FraudReport risk={fraud.risk} networkConfigured={fraud.networkConfigured} compact />
              ) : (
                <div className="bg-bindu-light-grey rounded-xl border border-bindu-border-grey p-3 text-[11px] text-bindu-text-muted">
                  Not checked yet — runs a live courier lookup only when you click.
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className={sectionTitle}>
                <User className="w-3.5 h-3.5" /> Customer &amp; delivery
              </h3>
              <div className="bg-white rounded-xl border border-bindu-border-grey p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-bindu-text-muted">Name</span>
                  <span className="font-semibold text-bindu-navy">{order.shippingName || "N/A"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-bindu-text-muted">Phone</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium text-bindu-navy">{order.shippingPhone}</span>
                    <button onClick={copyPhone} title="Copy phone" className="p-1 rounded text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey">
                      <Copy className="w-3 h-3" />
                    </button>
                    <a
                      href={`https://wa.me/${String(order.shippingPhone).replace(/\D/g, "").replace(/^0/, "880")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-600 hover:text-emerald-700 p-1"
                      title="WhatsApp customer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
                <div className="flex items-start justify-between gap-4 pt-1 border-t border-bindu-border-grey">
                  <span className="text-bindu-text-muted shrink-0">Address</span>
                  <span className="text-right text-bindu-navy">
                    {[order.shippingAddress, order.shippingArea, order.shippingDistrict].filter(Boolean).join(", ")}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className={sectionTitle}>
                  <Package className="w-3.5 h-3.5" /> Order items ({order.items?.length || 0})
                </h3>
                {canEdit && (
                  <button onClick={() => setIsEditingItems(true)} className="flex items-center gap-1 text-[11px] font-semibold text-bindu-orange hover:text-bindu-navy transition-colors">
                    <Edit className="w-3 h-3" /> Edit / swap items
                  </button>
                )}
              </div>
              <div className="bg-white rounded-xl border border-bindu-border-grey divide-y divide-bindu-border-grey overflow-hidden">
                {order.items?.map((item: any) => {
                  const img = item.product?.images?.[0]?.url
                  return (
                    <div key={item.id} className="flex items-center gap-3 p-3 text-xs">
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt={item.productName} className="w-12 h-12 rounded-lg object-cover bg-bindu-light-grey border border-bindu-border-grey shrink-0" />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-bindu-light-grey border border-bindu-border-grey flex items-center justify-center text-bindu-text-muted shrink-0">
                          <Package className="w-5 h-5" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-bindu-navy truncate">{item.productName}</p>
                        <p className="text-bindu-text-muted text-[11px] mt-0.5">
                          {item.size || "Standard"} · {item.color || "Default"}
                        </p>
                        <p className="text-bindu-text-muted font-mono mt-0.5">Qty {item.quantity} × ৳{Number(item.price).toLocaleString()}</p>
                      </div>
                      <div className="text-right font-bold text-bindu-navy font-mono shrink-0">৳{(Number(item.price) * item.quantity).toLocaleString()}</div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className={sectionTitle}>
                <CreditCard className="w-3.5 h-3.5" /> Financial summary
              </h3>
              <div className="bg-white rounded-xl border border-bindu-border-grey p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-bindu-text-muted">Subtotal</span>
                  <span className="font-mono text-bindu-navy">৳{Number(order.subtotal).toLocaleString()}</span>
                </div>
                {Number(order.discount) > 0 && (
                  <div className="flex items-center justify-between text-emerald-600">
                    <span>Discount</span>
                    <span className="font-mono">-৳{Number(order.discount).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-bindu-text-muted">Shipping</span>
                  <span className="font-mono text-bindu-navy">৳{Number(order.shippingCharge).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-bindu-border-grey font-bold text-sm">
                  <span className="text-bindu-navy">Total</span>
                  <span className="text-bindu-navy font-mono text-base">৳{Number(order.total).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-bindu-text-muted text-[11px]">Payment</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-bindu-navy">{order.paymentMethod}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-bindu-light-grey text-bindu-text-muted border border-bindu-border-grey">{order.paymentStatus}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {order && (
          <div className="p-4 border-t border-bindu-border-grey bg-bindu-light-grey flex items-center justify-between gap-3">
            <Link href={`/print/orders/${order.id}/packing-slip`} target="_blank" className="text-xs font-semibold text-bindu-text-muted hover:text-bindu-navy transition-colors">
              Print packing slip
            </Link>
            <Link
              href={`/admin/orders/${order.id}`}
              className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-semibold transition-all"
            >
              Manage order <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        <OrderItemsEditorModal
          order={order}
          isOpen={isEditingItems}
          onClose={() => setIsEditingItems(false)}
          onSaved={() => {
            if (order) onStatusChange?.(order.id, order.status)
            fetch(`/api/admin/orders/${order.id}`)
              .then((r) => r.json())
              .then((d) => d && !d.error && setOrder(d))
              .catch(() => {})
          }}
        />
      </div>
    </div>
  )
}
