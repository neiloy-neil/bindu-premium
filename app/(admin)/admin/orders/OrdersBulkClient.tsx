"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Eye, Printer, AlertTriangle, PanelRightOpen, MessageSquare, Edit, Truck, Copy, Download, Zap } from "lucide-react"
import OrderQuickDrawer from "@/components/admin/OrderQuickDrawer"
import OrderItemsEditorModal from "@/components/admin/OrderItemsEditorModal"
import FraudCheckButton from "@/components/admin/FraudCheckButton"
import { cn } from "@/lib/utils"

const STATUS_COLORS: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "Draft", cls: "bg-bindu-light-grey text-bindu-text-muted border-bindu-border-grey" },
  PENDING: { label: "Pending", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  CONFIRMED: { label: "Confirmed", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  PACKED: { label: "Packed", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  SHIPPED: { label: "Shipped", cls: "bg-purple-50 text-purple-700 border-purple-200" },
  DELIVERED: { label: "Delivered", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  PARTIALLY_DELIVERED: { label: "Partial", cls: "bg-teal-50 text-teal-700 border-teal-200" },
  CANCELLED: { label: "Cancelled", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  RETURNED: { label: "Returned", cls: "bg-orange-50 text-orange-700 border-orange-200" },
}

const RISK_COLORS: Record<string, string> = {
  LOW: "bg-emerald-50 text-emerald-700 border-emerald-200",
  MEDIUM: "bg-amber-50 text-amber-700 border-amber-200",
  HIGH: "bg-rose-50 text-rose-700 border-rose-200",
}

type Order = {
  id: string
  orderNumber: string
  orderType?: string
  shippingName: string
  shippingPhone?: string
  createdAt: string
  total: number
  paymentMethod: string
  paymentStatus: string
  partialCollectedAmount?: number | string | null
  status: string
  items?: any[]
  delivery?: { courier?: string; trackingCode?: string; consignmentId?: string; status?: string } | null
  user?: { name: string; email?: string } | null
}

type RiskInfo = { riskLevel: string; successRate: number | null }

export default function OrdersBulkClient({
  orders: initialOrders,
  riskByPhone = {},
}: {
  orders: Order[]
  riskByPhone?: Record<string, RiskInfo>
}) {
  const router = useRouter()
  const [orders, setOrders] = useState<Order[]>(initialOrders)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkStatus, setBulkStatus] = useState("")
  const [loading, setLoading] = useState(false)
  const [isBulkDispatching, setIsBulkDispatching] = useState(false)
  const [drawerOrderId, setDrawerOrderId] = useState<string | null>(null)
  const [editingOrder, setEditingOrder] = useState<any | null>(null)

  useEffect(() => {
    setOrders(initialOrders)
    setSelected(new Set())
  }, [initialOrders])

  const allSelected = orders.length > 0 && selected.size === orders.length
  const someSelected = selected.size > 0

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(orders.map((o) => o.id)))
  const toggle = (id: string) => {
    const next = new Set(selected)
    next.has(id) ? next.delete(id) : next.add(id)
    setSelected(next)
  }

  async function applyBulk() {
    if (!bulkStatus || selected.size === 0) return
    setLoading(true)
    try {
      const res = await fetch("/api/admin/orders/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selected), action: "UPDATE_STATUS", status: bulkStatus }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      toast.success(`${data.updated} order${data.updated !== 1 ? "s" : ""} updated to ${bulkStatus}`)
      setOrders((prev) => prev.map((o) => (selected.has(o.id) ? { ...o, status: bulkStatus } : o)))
      setSelected(new Set())
      setBulkStatus("")
      router.refresh()
    } catch (e: any) {
      toast.error(e.message || "Failed to update orders")
    } finally {
      setLoading(false)
    }
  }

  async function handleBulkDispatchSteadfast() {
    if (selected.size === 0) return
    setIsBulkDispatching(true)
    try {
      const res = await fetch("/api/admin/orders/bulk-dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds: Array.from(selected) }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(`Dispatched ${data.dispatched} order${data.dispatched === 1 ? "" : "s"} to Steadfast${data.failed > 0 ? ` (${data.failed} skipped/failed)` : ""}`)
        setSelected(new Set())
        router.refresh()
      } else {
        toast.error(data.error || "Failed to bulk dispatch to Steadfast")
      }
    } catch (err: any) {
      toast.error(err.message || "Error bulk dispatching to Steadfast")
    } finally {
      setIsBulkDispatching(false)
    }
  }

  const printSelected = () => window.open(`/print/orders/bulk-packing-slip?ids=${encodeURIComponent(Array.from(selected).join(","))}`, "_blank")

  const handleStatusChangeFromDrawer = (orderId: string, newStatus: string) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)))
    router.refresh()
  }

  const copyPhone = (phone: string, e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard.writeText(phone)
    toast.success(`Copied ${phone}`)
  }

  return (
    <>
      <div
        className={cn(
          "px-3 sm:px-4 py-3 border-b flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between transition-all duration-200 text-xs",
          someSelected ? "bg-bindu-orange/5 border-bindu-orange/30" : "bg-bindu-light-grey border-bindu-border-grey"
        )}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3 min-w-0">
          <span className={cn("font-medium", someSelected ? "text-bindu-navy font-bold" : "text-bindu-text-muted")}>
            {someSelected ? `${selected.size} order${selected.size > 1 ? "s" : ""} selected` : `${orders.length} orders shown`}
          </span>
          {someSelected && (
            <div className="flex w-full sm:w-auto items-center gap-2">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                className="h-9 sm:h-8 min-w-0 flex-1 sm:flex-none rounded-lg border border-bindu-border-grey bg-white px-2.5 py-1 text-xs text-bindu-navy font-semibold focus:outline-none focus:ring-1 focus:ring-bindu-orange"
              >
                <option value="">Set bulk status…</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="PACKED">Packed</option>
                <option value="SHIPPED">Shipped</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <Button size="sm" onClick={applyBulk} disabled={!bulkStatus || loading} className="h-9 sm:h-8 text-xs bg-bindu-navy hover:bg-bindu-orange text-white font-semibold">
                {loading ? "Updating…" : "Apply"}
              </Button>
            </div>
          )}
        </div>

        {someSelected && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={handleBulkDispatchSteadfast}
              disabled={isBulkDispatching || loading}
              className="h-9 sm:h-8 text-xs gap-1.5 bg-bindu-orange hover:bg-bindu-navy text-white font-bold"
            >
              <Zap className={cn("h-3.5 w-3.5", isBulkDispatching && "animate-spin")} />
              {isBulkDispatching ? "Dispatching…" : "Bulk dispatch to Steadfast"}
            </Button>
            <Button size="sm" variant="outline" onClick={printSelected} className="h-9 sm:h-8 text-xs gap-1.5 bg-white">
              <Printer className="h-3.5 w-3.5" /> Print packing slips
            </Button>
            <a href={`/api/admin/orders/export?ids=${Array.from(selected).join(",")}`}>
              <Button size="sm" variant="outline" className="h-9 sm:h-8 text-xs gap-1.5 bg-white">
                <Download className="h-3.5 w-3.5" /> Export
              </Button>
            </a>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())} className="h-9 sm:h-8 text-xs text-bindu-text-muted">
              Clear
            </Button>
          </div>
        )}
      </div>

      {/* Mobile: stacked cards */}
      <div className="md:hidden">
        {orders.length > 0 && (
          <label className="flex items-center gap-2.5 px-3 py-2.5 border-b border-bindu-border-grey bg-white text-xs font-semibold text-bindu-text-muted">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} className="h-4 w-4 rounded border-bindu-border-grey cursor-pointer accent-[#071B3B]" aria-label="Select all orders" />
            Select all
          </label>
        )}
        {orders.length === 0 ? (
          <p className="text-center py-12 text-bindu-text-muted text-xs">No orders match your filters.</p>
        ) : (
          <ul className="divide-y divide-bindu-border-grey">
            {orders.map((order) => {
              const phone = order.shippingPhone || ""
              const risk = phone ? riskByPhone[phone.trim()] : undefined
              const isSelected = selected.has(order.id)
              const statusInfo = STATUS_COLORS[order.status] || { label: order.status, cls: STATUS_COLORS.DRAFT.cls }
              const customerName = order.user?.name || order.shippingName || "Guest customer"
              const itemCount = order.items?.length || 0
              const firstItem = order.items?.[0]?.productName
              return (
                <li key={order.id} className={cn("p-3 bg-white", isSelected && "bg-bindu-orange/5")}>
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggle(order.id)}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-bindu-border-grey cursor-pointer accent-[#071B3B]"
                      aria-label={`Select ${order.orderNumber}`}
                    />
                    <button type="button" onClick={() => setDrawerOrderId(order.id)} className="min-w-0 flex-1 text-left">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-sm font-bold text-bindu-navy">{order.orderNumber}</span>
                          <p className="text-[11px] text-bindu-text-muted">
                            {new Date(order.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} ·{" "}
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-sm font-bold text-bindu-navy">৳{Number(order.total).toLocaleString()}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-bindu-navy truncate">{customerName}</p>
                      {firstItem && (
                        <p className="text-[11px] text-bindu-text-muted truncate">
                          {firstItem}
                          {itemCount > 1 ? ` +${itemCount - 1} more` : ""}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border", statusInfo.cls)}>{statusInfo.label}</span>
                        {order.orderType === "EXCHANGE" && <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">EXCHANGE</span>}
                        <span className="text-[11px] font-medium text-bindu-text-muted">{order.paymentMethod}</span>
                        <span
                          className={cn(
                            "text-[9px] font-mono px-1 rounded font-semibold border",
                            order.paymentStatus === "PAID" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-bindu-light-grey text-bindu-text-muted border-bindu-border-grey"
                          )}
                        >
                          {order.paymentStatus}
                        </span>
                        {order.status === "PARTIALLY_DELIVERED" && order.partialCollectedAmount != null && (
                          <span className="text-[10px] font-semibold text-teal-700">Collected ৳{Math.round(Number(order.partialCollectedAmount)).toLocaleString()}</span>
                        )}
                        {risk && risk.riskLevel !== "NEW" && (
                          <span className={cn("inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border", RISK_COLORS[risk.riskLevel])}>
                            {risk.riskLevel === "HIGH" && <AlertTriangle className="h-3 w-3" />}
                            {risk.riskLevel}
                          </span>
                        )}
                        {order.delivery?.trackingCode && (
                          <span className="inline-flex max-w-full items-center gap-1 text-[10px] font-mono text-bindu-text-muted bg-bindu-light-grey px-1.5 rounded border border-bindu-border-grey">
                            <Truck className="w-2.5 h-2.5 shrink-0" />
                            <span className="truncate">{order.delivery.trackingCode}</span>
                          </span>
                        )}
                      </div>
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 pl-7">
                    <Button variant="outline" size="sm" onClick={() => setDrawerOrderId(order.id)} className="h-9 gap-1.5 text-xs font-semibold">
                      <PanelRightOpen className="h-3.5 w-3.5" /> Inspect
                    </Button>
                    {!["SHIPPED", "DELIVERED", "PARTIALLY_DELIVERED", "CANCELLED", "RETURNED"].includes(order.status) && (
                      <Button variant="outline" size="icon" onClick={() => setEditingOrder(order)} className="h-9 w-9 text-bindu-orange" title="Edit items / swap variants">
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                    <Link href={`/admin/orders/${order.id}`}>
                      <Button variant="outline" size="icon" className="h-9 w-9" title="Full details">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    {phone && (
                      <a
                        href={`https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "880")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border text-emerald-600"
                        title="WhatsApp customer"
                      >
                        <MessageSquare className="h-4 w-4" />
                      </a>
                    )}
                    {phone && <FraudCheckButton phone={phone} label="Fraud check" />}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-bindu-light-grey hover:bg-bindu-light-grey">
              <TableHead className="w-10 pl-4">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} className="rounded border-bindu-border-grey cursor-pointer accent-[#071B3B]" aria-label="Select all orders" />
              </TableHead>
              <TableHead className="text-xs font-bold text-bindu-navy">Order &amp; date</TableHead>
              <TableHead className="text-xs font-bold text-bindu-navy">Customer</TableHead>
              <TableHead className="text-xs font-bold text-bindu-navy">Items</TableHead>
              <TableHead className="text-xs font-bold text-bindu-navy">Total &amp; payment</TableHead>
              <TableHead className="text-xs font-bold text-bindu-navy">Status &amp; courier</TableHead>
              <TableHead className="text-xs font-bold text-bindu-navy">Risk</TableHead>
              <TableHead className="text-right text-xs font-bold text-bindu-navy pr-4">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-16 text-bindu-text-muted text-xs">
                  No orders match your filters.
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => {
                const phone = order.shippingPhone || ""
                const risk = phone ? riskByPhone[phone.trim()] : undefined
                const isSelected = selected.has(order.id)
                const statusInfo = STATUS_COLORS[order.status] || { label: order.status, cls: STATUS_COLORS.DRAFT.cls }
                const customerName = order.user?.name || order.shippingName || "Guest customer"
                const firstItem = order.items?.[0]?.productName || "—"
                const itemCount = order.items?.length || 0

                return (
                  <TableRow
                    key={order.id}
                    className={cn("transition-colors text-xs cursor-pointer group hover:bg-bindu-light-grey", isSelected && "bg-bindu-orange/5")}
                    onClick={() => setDrawerOrderId(order.id)}
                  >
                    <TableCell className="pl-4" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={isSelected} onChange={() => toggle(order.id)} className="rounded border-bindu-border-grey cursor-pointer accent-[#071B3B]" aria-label={`Select ${order.orderNumber}`} />
                    </TableCell>

                    <TableCell className="py-3.5">
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-bindu-navy group-hover:text-bindu-orange transition-colors">{order.orderNumber}</span>
                        {order.orderType === "EXCHANGE" && (
                          <span className="mt-0.5 w-fit rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">EXCHANGE</span>
                        )}
                        <span className="text-[11px] text-bindu-text-muted mt-0.5 whitespace-nowrap">
                          {new Date(order.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} ·{" "}
                          {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-bindu-light-grey border border-bindu-border-grey text-bindu-navy font-bold text-xs flex items-center justify-center shrink-0 group-hover:border-bindu-orange transition-colors">
                          {customerName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-bindu-navy truncate">{customerName}</p>
                          {phone && (
                            <div className="flex items-center gap-1 mt-0.5" onClick={(e) => e.stopPropagation()}>
                              <span className="font-mono text-[11px] text-bindu-text-muted">{phone}</span>
                              <button onClick={(e) => copyPhone(phone, e)} title="Copy phone number" className="text-bindu-text-muted hover:text-bindu-navy p-0.5">
                                <Copy className="w-2.5 h-2.5" />
                              </button>
                              <a
                                href={`https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "880")}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-emerald-600 hover:text-emerald-700 p-0.5"
                                title="WhatsApp customer"
                              >
                                <MessageSquare className="w-3 h-3" />
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="min-w-0 max-w-[200px]">
                        <p className="font-medium text-bindu-navy truncate">{firstItem}</p>
                        <p className="text-[11px] text-bindu-text-muted mt-0.5">
                          {itemCount} {itemCount === 1 ? "item" : "items"}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-bindu-navy">৳{Number(order.total).toLocaleString()}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[11px] font-medium text-bindu-text-muted">{order.paymentMethod}</span>
                          <span
                            className={cn(
                              "text-[9px] font-mono px-1 rounded font-semibold border",
                              order.paymentStatus === "PAID"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-bindu-light-grey text-bindu-text-muted border-bindu-border-grey"
                            )}
                          >
                            {order.paymentStatus}
                          </span>
                          {order.status === "PARTIALLY_DELIVERED" && order.partialCollectedAmount != null && (
                            <span className="text-[10px] font-semibold text-teal-700">Collected ৳{Math.round(Number(order.partialCollectedAmount)).toLocaleString()}</span>
                          )}
                          
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col gap-1 items-start">
                        <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border", statusInfo.cls)}>
                          {statusInfo.label}
                        </span>
                        {order.delivery?.trackingCode && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-bindu-text-muted bg-bindu-light-grey px-1.5 rounded border border-bindu-border-grey truncate max-w-[140px]">
                            <Truck className="w-2.5 h-2.5 shrink-0" />
                            <span className="truncate">{order.delivery.trackingCode}</span>
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-col items-start gap-1">
                        {risk && risk.riskLevel !== "NEW" ? (
                          <span className={cn("inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border", RISK_COLORS[risk.riskLevel])}>
                            {risk.riskLevel === "HIGH" && <AlertTriangle className="h-3 w-3" />}
                            {risk.riskLevel}
                            {risk.successRate !== null && ` · ${Math.round((risk.successRate ?? 0) * 100)}%`}
                          </span>
                        ) : (
                          <span className="text-[11px] text-bindu-text-muted">New customer</span>
                        )}
                        {phone && <FraudCheckButton phone={phone} label="Fraud check" />}
                      </div>
                    </TableCell>

                    <TableCell className="text-right pr-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setDrawerOrderId(order.id)} className="h-7 px-2 text-xs font-semibold text-bindu-text-muted hover:text-bindu-navy rounded-lg gap-1">
                          <PanelRightOpen className="h-3.5 w-3.5" />
                          <span>Inspect</span>
                        </Button>
                        {!["SHIPPED", "DELIVERED", "PARTIALLY_DELIVERED", "CANCELLED", "RETURNED"].includes(order.status) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditingOrder(order)}
                            className="h-7 w-7 text-bindu-orange hover:text-bindu-navy hover:bg-bindu-orange/10 rounded-lg"
                            title="Edit items / swap variants"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Link href={`/admin/orders/${order.id}`}>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-bindu-text-muted hover:text-bindu-navy rounded-lg" title="Full details">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      <OrderQuickDrawer orderId={drawerOrderId} onClose={() => setDrawerOrderId(null)} onStatusChange={handleStatusChangeFromDrawer} />

      {editingOrder && (
        <OrderItemsEditorModal
          order={editingOrder}
          isOpen={!!editingOrder}
          onClose={() => setEditingOrder(null)}
          onSaved={() => {
            setEditingOrder(null)
            router.refresh()
          }}
        />
      )}
    </>
  )
}
