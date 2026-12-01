"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import PartialDeliveryPanel from "@/components/admin/PartialDeliveryPanel"
import ExchangePanel from "@/components/admin/ExchangePanel"
import ApplyDiscountModal from "@/components/admin/ApplyDiscountModal"
import WhatsAppTemplateMenu from "@/components/admin/WhatsAppTemplateMenu"
import {
  Printer, AlertTriangle, ShieldCheck, MessageCircle, Check, RefreshCw, Truck, Edit, Package,
  ArrowLeft, Phone, PhoneCall, User, Clock, ExternalLink, Copy, FileText, Send, Mail, Zap, X, Tag,
  Loader2, FileEdit,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import type { CustomerRisk } from "@/lib/customerRisk"
import OrderItemsEditorModal from "@/components/admin/OrderItemsEditorModal"
import FraudReport from "@/components/admin/FraudReport"
import { fetchFraud, type FraudResult } from "@/components/admin/FraudCheckButton"
import { BD_GEO, getDistrictsByDivision, getUpazilasByDistrict } from "@/lib/bd-geo"

const RISK_BADGE_CLASS: Record<string, string> = {
  LOW: "bg-bindu-success/10 text-bindu-success border-bindu-success/30",
  MEDIUM: "bg-bindu-orange/10 text-bindu-orange border-bindu-orange/30",
  HIGH: "bg-bindu-red/10 text-bindu-red border-bindu-red/30",
  NEW: "bg-bindu-light-grey text-bindu-text-muted border-bindu-border-grey",
}

const STATUS_BADGE_CLASS: Record<string, string> = {
  DRAFT: "bg-bindu-light-grey text-bindu-text-muted border-bindu-border-grey",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  CONFIRMED: "bg-blue-50 text-blue-700 border-blue-200",
  PACKED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  SHIPPED: "bg-purple-50 text-purple-700 border-purple-200",
  DELIVERED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PARTIALLY_DELIVERED: "bg-teal-50 text-teal-700 border-teal-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
  RETURNED: "bg-orange-50 text-orange-700 border-orange-200",
}

const PAYMENT_STATUS_BADGE: Record<string, string> = {
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PARTIAL: "bg-amber-50 text-amber-700 border-amber-200",
  UNPAID: "bg-bindu-light-grey text-bindu-text-muted border-bindu-border-grey",
  REFUNDED: "bg-rose-50 text-rose-700 border-rose-200",
}

const STEPPER_STAGES = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"] as const
const EXCEPTION_STATUSES = ["CANCELLED", "RETURNED"]
const LOCKED_FOR_EDIT = ["SHIPPED", "DELIVERED", "PARTIALLY_DELIVERED", "CANCELLED", "RETURNED"]

const cardClass = "bg-white border border-bindu-border-grey rounded-2xl shadow-sm"
const labelClass = "text-[10px] font-bold uppercase tracking-wider text-bindu-text-muted"
const fieldClass =
  "w-full h-9 rounded-lg border border-bindu-border-grey bg-white px-3 text-xs font-medium text-bindu-navy focus:outline-none focus:ring-1 focus:ring-bindu-orange"

function OrderStepper({
  status,
  loading,
  onAdvance,
}: {
  status: string
  loading: boolean
  onAdvance: (status: string) => void
}) {
  const isException = EXCEPTION_STATUSES.includes(status)
  const currentIndex = STEPPER_STAGES.indexOf((status === "PARTIALLY_DELIVERED" ? "DELIVERED" : status) as any)

  return (
    <div className="space-y-4">
      <div className="relative flex items-center justify-between">
        {STEPPER_STAGES.map((stage, i) => {
          const isDone = !isException && i < currentIndex
          const isActive = !isException && i === currentIndex
          const isNext = !isException && !loading && i === currentIndex + 1
          return (
            <div key={stage} className="flex items-center flex-1 last:flex-none">
              <button
                type="button"
                disabled={!isNext}
                onClick={() => isNext && onAdvance(stage)}
                title={isNext ? `Advance to ${stage}` : stage}
                className={cn(
                  "relative z-10 flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold shrink-0 transition-all",
                  isDone && "bg-emerald-600 text-white hover:bg-emerald-700",
                  isActive && "bg-bindu-navy text-white ring-4 ring-bindu-navy/10",
                  isNext && "border-2 border-dashed border-bindu-orange text-bindu-orange hover:bg-bindu-orange/10 cursor-pointer animate-pulse",
                  !isDone && !isActive && !isNext && "border border-bindu-border-grey bg-bindu-light-grey text-bindu-text-muted cursor-default"
                )}
              >
                {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : i + 1}
              </button>
              {i < STEPPER_STAGES.length - 1 && (
                <div className={cn("h-1 flex-1 mx-1.5 rounded-full transition-all", isDone ? "bg-emerald-600" : "bg-bindu-border-grey")} />
              )}
            </div>
          )
        })}
      </div>

      <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider px-0.5">
        {STEPPER_STAGES.map((stage) => (
          <span key={stage} className={stage === (status === "PARTIALLY_DELIVERED" ? "DELIVERED" : status) ? "text-bindu-navy font-extrabold" : "text-bindu-text-muted"}>
            {stage}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-bindu-border-grey">
        {isException ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
              Status: {status}
            </span>
            {status === "CANCELLED" && (
              <button
                type="button"
                onClick={() => onAdvance("CONFIRMED")}
                disabled={loading}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200 disabled:opacity-50"
              >
                <RefreshCw className="w-3 h-3" /> Reactivate
              </button>
            )}
          </div>
        ) : (
          <span className="text-[11px] text-bindu-text-muted">
            {currentIndex >= 0 && currentIndex < STEPPER_STAGES.length - 1 ? (
              <>Click <strong className="text-bindu-navy">{STEPPER_STAGES[currentIndex + 1]}</strong> to advance.</>
            ) : (
              <span className="text-emerald-700 font-semibold">Order fulfilment completed</span>
            )}
          </span>
        )}

        <select
          value={isException ? status : ""}
          onChange={(e) => e.target.value && onAdvance(e.target.value)}
          disabled={loading}
          className="h-7 text-xs rounded-lg border border-bindu-border-grey bg-bindu-light-grey px-2 font-medium text-bindu-navy focus:outline-none focus:ring-1 focus:ring-bindu-orange"
        >
          <option value="">Exception / return…</option>
          <option value="CANCELLED">Mark cancelled</option>
          <option value="RETURNED">Mark returned</option>
        </select>
      </div>
    </div>
  )
}

export default function OrderDetailsClient({
  initialOrder,
  customerRisk,
}: {
  initialOrder: any
  customerRisk?: CustomerRisk | null
}) {
  const router = useRouter()
  const [order, setOrder] = useState(initialOrder)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<"items" | "fulfilment" | "messages">("items")
  const [isEditingItems, setIsEditingItems] = useState(false)
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false)

  const [tags, setTags] = useState<string[]>(Array.isArray(initialOrder.tags) ? initialOrder.tags : [])
  const [tagInput, setTagInput] = useState("")
  const [codNote, setCodNote] = useState<string>(initialOrder.codCallNote || "")
  const [codNoteSaving, setCodNoteSaving] = useState(false)
  const codVerified = tags.includes("cod-verified")

  const [messages, setMessages] = useState<any[]>([])
  const [msgText, setMsgText] = useState("")
  const [msgLoading, setMsgLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const [deliveryData, setDeliveryData] = useState({
    courier: initialOrder.delivery?.courier || "STEADFAST",
    consignmentId: initialOrder.delivery?.consignmentId || "",
    trackingCode: initialOrder.delivery?.trackingCode || "",
  })
  const [sendingToSteadfast, setSendingToSteadfast] = useState(false)

  const [fraud, setFraud] = useState<FraudResult | null>(null)
  const [fraudLoading, setFraudLoading] = useState(false)

  const [isEditingShipping, setIsEditingShipping] = useState(false)
  const [shippingSaving, setShippingSaving] = useState(false)
  const [shippingErrors, setShippingErrors] = useState<Record<string, string>>({})
  const [matchedUser, setMatchedUser] = useState<any | null>(null)
  const [lookingUpUser, setLookingUpUser] = useState(false)
  const blankShipping = (o: any) => ({
    name: o.shippingName || "",
    phone: o.shippingPhone || "",
    email: o.user?.email || o.guestEmail || "",
    address: o.shippingAddress || "",
    division: o.shippingDivision || "",
    district: o.shippingDistrict || "",
    area: o.shippingArea || "",
    linkToUser: false,
    sendConfirmationEmail: false,
  })
  const [shippingForm, setShippingForm] = useState(() => blankShipping(initialOrder))
  const canEditShipping = !LOCKED_FOR_EDIT.includes(order.status)
  const canEditItems = !LOCKED_FOR_EDIT.includes(order.status)
  const isDraft = order.status === "DRAFT"

  // Re-sync local state after router.refresh() delivers a fresh server copy of the order
  useEffect(() => {
    setOrder(initialOrder)
    setTags(Array.isArray(initialOrder.tags) ? initialOrder.tags : [])
    setCodNote(initialOrder.codCallNote || "")
    setDeliveryData({
      courier: initialOrder.delivery?.courier || "STEADFAST",
      consignmentId: initialOrder.delivery?.consignmentId || "",
      trackingCode: initialOrder.delivery?.trackingCode || "",
    })
  }, [initialOrder])

  useEffect(() => {
    fetch(`/api/admin/orders/${initialOrder.id}/messages`)
      .then((r) => r.json())
      .then((d) => setMessages(Array.isArray(d) ? d : []))
      .catch(() => {})
  }, [initialOrder.id])

  useEffect(() => {
    if (tab === "messages") messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, tab])

  // Look up a registered customer while the admin edits the email address
  useEffect(() => {
    const email = shippingForm.email?.trim()
    if (!isEditingShipping || !email || !/\S+@\S+\.\S+/.test(email)) {
      setMatchedUser(null)
      return
    }
    const t = setTimeout(() => {
      setLookingUpUser(true)
      fetch(`/api/admin/customers/lookup?email=${encodeURIComponent(email)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data?.exists && data?.user) {
            setMatchedUser(data.user)
            if (order.userId !== data.user.id) setShippingForm((p) => ({ ...p, linkToUser: true }))
          } else {
            setMatchedUser(null)
            setShippingForm((p) => ({ ...p, linkToUser: false }))
          }
        })
        .catch(() => setMatchedUser(null))
        .finally(() => setLookingUpUser(false))
    }, 300)
    return () => clearTimeout(t)
  }, [shippingForm.email, isEditingShipping, order.userId])

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast.success(`Copied ${label}`)
  }

  const patchOrder = async (body: Record<string, unknown>, okMsg: string, failMsg: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        const updated = await res.json()
        setOrder((o: any) => ({ ...o, ...(updated.status ? { status: updated.status } : {}), ...(updated.paymentStatus ? { paymentStatus: updated.paymentStatus } : {}) }))
        toast.success(okMsg)
        router.refresh()
      } else {
        toast.error(failMsg)
      }
    } finally {
      setLoading(false)
    }
  }
  const updateStatus = (status: string) => patchOrder({ status }, `Order status set to ${status}`, "Failed to update order status")
  const updatePaymentStatus = (paymentStatus: string) =>
    patchOrder({ paymentStatus }, `Payment status set to ${paymentStatus}`, "Failed to update payment status")

  const convertDraft = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/draft-to-order`, { method: "POST" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Failed to convert draft")
      setOrder((o: any) => ({ ...o, status: "PENDING" }))
      toast.success("Draft converted to a live order")
      router.refresh()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  const saveTags = async (next: string[]) => {
    setTags(next)
    const res = await fetch(`/api/admin/orders/${order.id}/tags`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags: next }),
    })
    if (!res.ok) toast.error("Failed to save tags")
  }
  const addTag = async () => {
    const t = tagInput.trim().toLowerCase().replace(/\s+/g, "-")
    setTagInput("")
    if (!t || tags.includes(t)) return
    await saveTags([...tags, t])
  }
  const removeTag = (t: string) => saveTags(tags.filter((x) => x !== t))
  const toggleCodVerified = () => (codVerified ? removeTag("cod-verified") : saveTags([...tags, "cod-verified"]))

  const saveCodNote = async () => {
    setCodNoteSaving(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/cod-note`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codCallNote: codNote }),
      })
      res.ok ? toast.success("Call note saved") : toast.error("Failed to save note")
    } catch {
      toast.error("Failed to save note")
    } finally {
      setCodNoteSaving(false)
    }
  }

  const sendMessage = async () => {
    if (!msgText.trim()) return
    setMsgLoading(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msgText }),
      })
      if (res.ok) {
        const d = await res.json()
        setMessages((prev) => [...prev, d])
        setMsgText("")
      }
    } finally {
      setMsgLoading(false)
    }
  }

  const sendToSteadfast = async () => {
    setSendingToSteadfast(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/steadfast`, { method: "POST", headers: { "Content-Type": "application/json" } })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to send to Steadfast")
      setDeliveryData({
        courier: "STEADFAST",
        consignmentId: String(data.consignment.consignment_id),
        trackingCode: data.consignment.tracking_code,
      })
      toast.success(`Sent to Steadfast — tracking ${data.consignment.tracking_code}`)
      router.refresh()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSendingToSteadfast(false)
    }
  }

  const refreshCourierTracking = async () => {
    if (!deliveryData.consignmentId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/courier/steadfast?consignmentId=${encodeURIComponent(deliveryData.consignmentId)}`)
      const data = await res.json()
      if (res.ok) {
        toast.success(`Steadfast status: ${data.internalStatus ?? data.status}`)
        router.refresh()
      } else {
        toast.error(data.error || "Failed to refresh tracking")
      }
    } catch (err: any) {
      toast.error(err.message || "Error syncing tracking")
    } finally {
      setLoading(false)
    }
  }

  const saveDelivery = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/delivery`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(deliveryData),
      })
      if (res.ok) {
        toast.success("Delivery information saved")
        router.refresh()
      } else {
        toast.error("Failed to save delivery info")
      }
    } finally {
      setLoading(false)
    }
  }

  const runFraudCheck = async () => {
    if (!order.shippingPhone) return toast.error("Order is missing a shipping phone number")
    setFraudLoading(true)
    try {
      setFraud(await fetchFraud(order.shippingPhone, true))
    } catch (err: any) {
      toast.error(err.message || "Fraud check failed")
    } finally {
      setFraudLoading(false)
    }
  }

  const startEditingShipping = () => {
    setShippingForm(blankShipping(order))
    setMatchedUser(null)
    setShippingErrors({})
    setIsEditingShipping(true)
  }

  const saveShipping = async () => {
    const errors: Record<string, string> = {}
    if (!shippingForm.name.trim()) errors.name = "Required"
    if (!shippingForm.phone.trim()) errors.phone = "Required"
    if (!shippingForm.district) errors.district = "Required"
    if (!shippingForm.area.trim()) errors.area = "Required"
    if (!shippingForm.address.trim()) errors.address = "Required"
    if (shippingForm.email && !/\S+@\S+\.\S+/.test(shippingForm.email.trim())) errors.email = "Invalid email"
    setShippingErrors(errors)
    if (Object.keys(errors).length) return

    setShippingSaving(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/shipping`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingName: shippingForm.name,
          shippingPhone: shippingForm.phone,
          email: shippingForm.email.trim() || null,
          linkToUser: shippingForm.linkToUser,
          sendConfirmationEmail: shippingForm.sendConfirmationEmail,
          shippingAddress: shippingForm.address,
          shippingDivision: shippingForm.division,
          shippingDistrict: shippingForm.district,
          shippingArea: shippingForm.area,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setOrder((o: any) => ({ ...o, ...data.order }))
        setFraud(null)
        toast.success("Delivery & customer details updated")
        setIsEditingShipping(false)
        router.refresh()
      } else {
        toast.error(data.error || "Failed to update delivery details")
      }
    } finally {
      setShippingSaving(false)
    }
  }

  const verifyCodViaWhatsApp = () => {
    const itemSummary = order.items.map((i: any) => `• ${i.productName} (${i.size}/${i.color}) x${i.quantity}`).join("\n")
    const address = [order.shippingAddress, order.shippingArea, order.shippingDistrict].filter(Boolean).join(", ")
    const message =
      `Hi ${order.shippingName}, this is Bindu Premium confirming your Cash on Delivery order *#${order.orderNumber}*:\n\n` +
      `${itemSummary}\n\nTotal due on delivery: ৳${Number(order.total).toLocaleString()}\nDelivery address: ${address}\n\n` +
      `Please reply to confirm so we can pack and dispatch your parcel. Thank you!`
    const phone = String(order.shippingPhone).replace(/\D/g, "").replace(/^0/, "880")
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer")
  }

  const riskLevel = fraud?.risk.riskLevel || customerRisk?.riskLevel
  const phoneDigits = String(order.shippingPhone || "").replace(/\D/g, "").replace(/^0/, "880")
  const districts = getDistrictsByDivision(shippingForm.division)
  const areaSuggestions = getUpazilasByDistrict(shippingForm.division, shippingForm.district)

  return (
    <div className="space-y-6 w-full pb-16">
      {/* Header */}
      <div className={cn(cardClass, "flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5")}>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/orders"
            className="p-2 rounded-xl text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey transition-colors border border-bindu-border-grey shrink-0"
            title="Back to orders"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-bindu-navy font-mono">{order.orderNumber}</h1>
              {order.orderType === "EXCHANGE" && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-600 text-white">EXCHANGE</span>
              )}
              <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-bold border", STATUS_BADGE_CLASS[order.status] || STATUS_BADGE_CLASS.DRAFT)}>
                {order.status}
              </span>
              <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-bold border", PAYMENT_STATUS_BADGE[order.paymentStatus] || PAYMENT_STATUS_BADGE.UNPAID)}>
                {order.paymentStatus}
              </span>
            </div>
            <p className="text-xs text-bindu-text-muted mt-1 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Placed {new Date(order.createdAt).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <a
            href={`/order/${order.id}/invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-bindu-border-grey bg-white text-xs font-semibold text-bindu-navy hover:bg-bindu-light-grey transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-bindu-text-muted" /> Invoice
          </a>
          <Link
            href={`/print/orders/${order.id}/packing-slip`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-bindu-border-grey bg-white text-xs font-semibold text-bindu-navy hover:bg-bindu-light-grey transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-bindu-text-muted" /> Packing slip
          </Link>
          {canEditItems && (
            <button
              onClick={() => setIsEditingItems(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-bindu-orange/10 border border-bindu-orange/30 text-xs font-bold text-bindu-orange hover:bg-bindu-orange/20 transition-colors"
            >
              <Edit className="w-3.5 h-3.5" /> Edit items &amp; variants
            </button>
          )}
        </div>
      </div>

      {isDraft && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-bindu-orange/5 border border-bindu-orange/30 rounded-2xl text-sm text-bindu-navy">
          <span className="flex items-center gap-2 font-semibold">
            <FileEdit className="w-4 h-4 text-bindu-orange shrink-0" />
            This is a draft quote. It does not reserve stock or count as a sale until you convert it to an order.
          </span>
          <button
            onClick={convertDraft}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-bindu-navy text-white text-xs font-bold hover:bg-bindu-orange transition-colors disabled:opacity-50 shrink-0"
          >
            {loading ? "Converting…" : "Convert to order"}
          </button>
        </div>
      )}

      <ExchangePanel order={{ ...initialOrder, status: order.status }} windowDays={initialOrder.exchangeWindowDays ?? 7} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── Main workspace ── */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center gap-2 border-b border-bindu-border-grey pb-1 overflow-x-auto no-scrollbar">
            {([
              ["items", Package, `Ordered items (${order.items?.length || 0})`],
              ["fulfilment", Truck, `Delivery & courier (${deliveryData.courier})`],
              ["messages", MessageCircle, `Customer thread${messages.length ? ` (${messages.length})` : ""}`],
            ] as const).map(([key, Icon, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  "px-3.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap",
                  tab === key ? "bg-bindu-navy text-white" : "text-bindu-text-muted hover:bg-bindu-light-grey"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {tab === "items" && (
            <div className={cn(cardClass, "overflow-hidden")}>
              <div className="p-4 sm:p-5 border-b border-bindu-border-grey flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-bindu-navy">Line items</h2>
                  <p className="text-xs text-bindu-text-muted mt-0.5">Products, variants and the price breakdown</p>
                </div>
                {canEditItems && (
                  <button
                    onClick={() => setIsEditingItems(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-bindu-orange bg-bindu-orange/10 hover:bg-bindu-orange/20 border border-bindu-orange/30 transition-colors"
                  >
                    <Edit className="w-3.5 h-3.5" /> Swap / modify items
                  </button>
                )}
              </div>

              <div className="divide-y divide-bindu-border-grey px-5">
                {order.items?.map((item: any) => {
                  const img = item.product?.images?.[0]?.url
                  return (
                    <div key={item.id} className="py-4 flex items-center justify-between gap-3 sm:gap-4">
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={img} alt={item.productName} className="w-14 h-14 rounded-xl object-cover bg-bindu-light-grey border border-bindu-border-grey shrink-0" />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-bindu-light-grey border border-bindu-border-grey flex items-center justify-center text-bindu-text-muted shrink-0">
                            <Package className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-bindu-navy text-sm truncate">{item.productName}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-bindu-light-grey text-bindu-navy text-[11px] font-semibold font-mono">{item.size || "Standard"}</span>
                            <span className="px-2 py-0.5 rounded-md bg-bindu-light-grey text-bindu-navy text-[11px] font-semibold font-mono">{item.color || "Default"}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-bindu-text-muted font-mono">৳{Number(item.price).toLocaleString()} × {item.quantity}</p>
                        <p className="text-sm font-extrabold text-bindu-navy font-mono mt-0.5">৳{(Number(item.price) * Number(item.quantity)).toLocaleString()}</p>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="bg-bindu-light-grey border-t border-bindu-border-grey p-4 sm:p-5 space-y-2.5 text-xs">
                <div className="flex justify-between text-bindu-text-muted font-medium">
                  <span>Subtotal</span>
                  <span className="font-mono font-bold text-bindu-navy">৳{Number(order.subtotal).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-bindu-text-muted font-medium">
                  <span>Delivery charge</span>
                  <span className="font-mono font-bold text-bindu-navy">+৳{Number(order.shippingCharge).toLocaleString()}</span>
                </div>
                {Number(order.giftWrapCharge) > 0 && (
                  <div className="flex justify-between text-bindu-text-muted font-medium">
                    <span>Gift wrap</span>
                    <span className="font-mono font-bold text-bindu-navy">+৳{Number(order.giftWrapCharge).toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-bindu-text-muted font-medium">
                  <span className={Number(order.discount) > 0 ? "text-emerald-700 font-semibold flex items-center gap-2" : ""}>
                    Discount
                    {order.coupon?.code && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">{order.coupon.code}</span>
                    )}
                  </span>
                  <span className="flex items-center gap-2">
                    {canEditItems && (
                      <button
                        type="button"
                        onClick={() => setIsApplyingDiscount(true)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
                      >
                        {Number(order.discount) > 0 ? "Edit / Remove" : "+ Add Coupon / Discount"}
                      </button>
                    )}
                    <span className={cn("font-mono font-bold", Number(order.discount) > 0 ? "text-emerald-700" : "text-bindu-text-muted")}>
                      {Number(order.discount) > 0 ? `-৳${Number(order.discount).toLocaleString()}` : "৳0"}
                    </span>
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm font-black text-bindu-navy pt-2 border-t border-bindu-border-grey">
                  <span>Grand total</span>
                  <span className="font-mono text-base">৳{Number(order.total).toLocaleString()}</span>
                </div>
                {order.paymentMethod === "COD" && order.paymentStatus !== "PAID" && (
                  <p className="text-[11px] text-bindu-text-muted pt-1">Cash due on delivery: <strong className="text-bindu-navy font-mono">৳{Number(order.total).toLocaleString()}</strong></p>
                )}
                {order.giftWrap && (
                  <p className="text-[11px] text-bindu-text-muted pt-1">
                    Gift wrapped{order.giftMessage ? <> — “{order.giftMessage}”</> : ""}
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === "fulfilment" && (
            <div className={cn(cardClass, "p-5 sm:p-6 space-y-6")}>
              <div className="flex items-center justify-between pb-4 border-b border-bindu-border-grey">
                <div>
                  <h2 className="text-sm font-bold text-bindu-navy flex items-center gap-2">
                    <Zap className="w-4 h-4 text-bindu-orange" /> Courier fulfilment
                  </h2>
                  <p className="text-xs text-bindu-text-muted mt-0.5">Book the parcel, keep tracking details and sync the live status</p>
                </div>
                {order.delivery?.status && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-bindu-navy/5 text-bindu-navy border border-bindu-border-grey">
                    Live: {order.delivery.status}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelClass}>Courier</label>
                  <select
                    value={deliveryData.courier}
                    onChange={(e) => setDeliveryData({ ...deliveryData, courier: e.target.value })}
                    className={fieldClass}
                  >
                    <option value="STEADFAST">Steadfast</option>
                    <option value="PATHAO">Pathao</option>
                    <option value="SELF">Self delivery</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className={labelClass}>Consignment ID</label>
                  <div className="relative flex items-center">
                    <input
                      value={deliveryData.consignmentId}
                      onChange={(e) => setDeliveryData({ ...deliveryData, consignmentId: e.target.value })}
                      placeholder="e.g. 192837482"
                      className={cn(fieldClass, "pr-9 font-mono")}
                    />
                    {deliveryData.consignmentId && (
                      <button type="button" onClick={() => copy(deliveryData.consignmentId, "consignment ID")} className="absolute right-2.5 text-bindu-text-muted hover:text-bindu-navy" title="Copy">
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className={labelClass}>Tracking code / link</label>
                  <div className="relative flex items-center">
                    <input
                      value={deliveryData.trackingCode}
                      onChange={(e) => setDeliveryData({ ...deliveryData, trackingCode: e.target.value })}
                      placeholder="Tracking code or URL"
                      className={cn(fieldClass, "pr-16 font-mono")}
                    />
                    {deliveryData.trackingCode && (
                      <div className="absolute right-2.5 flex items-center gap-1">
                        <a
                          href={deliveryData.trackingCode.startsWith("http") ? deliveryData.trackingCode : `https://steadfast.com.bd/t/${deliveryData.trackingCode}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 text-bindu-orange hover:text-bindu-navy"
                          title="Open live tracking"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button type="button" onClick={() => copy(deliveryData.trackingCode, "tracking code")} className="p-1 text-bindu-text-muted hover:text-bindu-navy" title="Copy">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                {deliveryData.courier === "STEADFAST" && !deliveryData.consignmentId ? (
                  <button
                    type="button"
                    onClick={sendToSteadfast}
                    disabled={sendingToSteadfast || isDraft}
                    className="flex-1 h-11 rounded-xl bg-bindu-orange hover:bg-bindu-navy text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <Zap className="w-4 h-4" />
                    {sendingToSteadfast ? "Booking Steadfast parcel…" : "Dispatch to Steadfast"}
                  </button>
                ) : deliveryData.consignmentId ? (
                  <button
                    type="button"
                    onClick={refreshCourierTracking}
                    disabled={loading}
                    className="flex-1 h-11 rounded-xl bg-bindu-light-grey hover:bg-bindu-border-grey text-bindu-navy text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} /> Sync live tracking
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={saveDelivery}
                  disabled={loading}
                  className="h-11 px-5 rounded-xl bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold transition-colors disabled:opacity-50"
                >
                  {loading ? "Saving…" : "Save delivery info"}
                </button>
              </div>
            </div>
          )}

          {tab === "messages" && (
            <div className={cn(cardClass, "p-4 sm:p-5 space-y-3")}>
              <h2 className="text-sm font-bold text-bindu-navy flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-bindu-orange" /> Customer thread
              </h2>
              <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                {messages.length === 0 && <p className="text-xs text-bindu-text-muted text-center py-10">No messages yet</p>}
                {messages.map((m: any) => (
                  <div key={m.id} className={`flex ${m.fromAdmin ? "justify-end" : "justify-start"}`}>
                    <div className={cn("max-w-[85%] rounded-xl px-3 py-2 text-xs", m.fromAdmin ? "bg-bindu-navy text-white" : "bg-bindu-light-grey text-bindu-navy")}>
                      <p className="whitespace-pre-wrap">{m.message}</p>
                      <p className={cn("text-[10px] mt-0.5", m.fromAdmin ? "text-white/60" : "text-bindu-text-muted")}>
                        {new Date(m.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
              <div className="flex gap-2 pt-3 border-t border-bindu-border-grey">
                <input
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                  placeholder="Reply to customer…"
                  className={cn(fieldClass, "flex-1")}
                />
                <button
                  onClick={sendMessage}
                  disabled={msgLoading || !msgText.trim()}
                  className="h-9 px-3 rounded-lg bg-bindu-navy hover:bg-bindu-orange text-white transition-colors disabled:opacity-50"
                  aria-label="Send message"
                >
                  {msgLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Side panel ── */}
        <div className="lg:col-span-4 space-y-5">
          {!isDraft && (
            <div className={cn(cardClass, "p-4 sm:p-5 space-y-4")}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-bindu-navy">Fulfilment progress</h2>
              <OrderStepper status={order.status} loading={loading} onAdvance={updateStatus} />
            </div>
          )}

          {order.status === "PARTIALLY_DELIVERED" && (
            <PartialDeliveryPanel
              orderId={order.id}
              items={order.items}
              partialSettledAt={order.partialSettledAt}
              partialCollectedAmount={order.partialCollectedAmount}
              hasConsignment={!!order.delivery?.consignmentId}
            />
          )}

          {/* Customer + fraud */}
          <div className={cn(cardClass, "p-4 sm:p-5 space-y-4")}>
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-bindu-navy">Customer &amp; shipping</h2>
              <div className="flex items-center gap-2">
                <WhatsAppTemplateMenu order={order} orderId={order.id} sentTags={order.tags ?? []} />
                {riskLevel && (
                  <span className={cn("px-2 py-0.5 rounded-md text-[10px] font-black border uppercase tracking-wider", RISK_BADGE_CLASS[riskLevel] || RISK_BADGE_CLASS.NEW)}>
                    {riskLevel === "NEW" ? "New" : `${riskLevel} risk`}
                  </span>
                )}
                {canEditShipping && !isEditingShipping && (
                  <button onClick={startEditingShipping} className="p-1.5 text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey rounded-lg transition" title="Edit delivery details">
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {isEditingShipping ? (
              <div className="space-y-2.5 text-xs">
                {([
                  ["name", "Full name", "text"],
                  ["phone", "Phone", "text"],
                  ["email", "Customer email", "email"],
                ] as const).map(([key, placeholder, type]) => (
                  <div key={key}>
                    <input
                      type={type}
                      value={(shippingForm as any)[key]}
                      onChange={(e) => setShippingForm({ ...shippingForm, [key]: e.target.value })}
                      placeholder={placeholder}
                      className={cn(fieldClass, shippingErrors[key] && "border-bindu-red")}
                    />
                    {shippingErrors[key] && <p className="text-[11px] text-bindu-red mt-0.5">{shippingErrors[key]}</p>}
                  </div>
                ))}

                {lookingUpUser && <p className="text-[11px] text-bindu-text-muted">Checking customer database…</p>}
                {matchedUser && (
                  <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl space-y-1.5 text-[11px] text-blue-900">
                    <p className="font-bold flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-blue-600" /> Registered user found: {matchedUser.name || matchedUser.email}
                    </p>
                    <label className="flex items-center gap-2 cursor-pointer font-semibold select-none">
                      <input
                        type="checkbox"
                        checked={shippingForm.linkToUser}
                        onChange={(e) => setShippingForm({ ...shippingForm, linkToUser: e.target.checked })}
                        className="w-3.5 h-3.5 cursor-pointer"
                      />
                      Link this order to their account
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={shippingForm.division}
                    onChange={(e) => setShippingForm({ ...shippingForm, division: e.target.value, district: "", area: "" })}
                    className={fieldClass}
                  >
                    <option value="">Division</option>
                    {BD_GEO.map((d) => (
                      <option key={d.name} value={d.name}>{d.name}</option>
                    ))}
                  </select>
                  <div>
                    <select
                      value={shippingForm.district}
                      onChange={(e) => setShippingForm({ ...shippingForm, district: e.target.value, area: "" })}
                      disabled={!shippingForm.division}
                      className={cn(fieldClass, "disabled:opacity-50", shippingErrors.district && "border-bindu-red")}
                    >
                      <option value="">District</option>
                      {districts.map((d) => (
                        <option key={d.name} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <input
                    list="admin-order-area-suggestions"
                    value={shippingForm.area}
                    onChange={(e) => setShippingForm({ ...shippingForm, area: e.target.value })}
                    placeholder="Area / thana"
                    className={cn(fieldClass, shippingErrors.area && "border-bindu-red")}
                  />
                  <datalist id="admin-order-area-suggestions">
                    {areaSuggestions.map((a) => (
                      <option key={a} value={a} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <textarea
                    value={shippingForm.address}
                    onChange={(e) => setShippingForm({ ...shippingForm, address: e.target.value })}
                    placeholder="Full address"
                    rows={2}
                    className={cn(fieldClass, "h-auto py-2 resize-none", shippingErrors.address && "border-bindu-red")}
                  />
                </div>
                {shippingForm.email && (
                  <label className="flex items-center gap-2 text-[11px] text-bindu-navy cursor-pointer font-medium select-none">
                    <input
                      type="checkbox"
                      checked={shippingForm.sendConfirmationEmail}
                      onChange={(e) => setShippingForm({ ...shippingForm, sendConfirmationEmail: e.target.checked })}
                      className="w-3.5 h-3.5 cursor-pointer"
                    />
                    <Mail className="w-3.5 h-3.5 text-bindu-text-muted" /> Send updated confirmation email
                  </label>
                )}
                <div className="flex items-center gap-2 pt-1">
                  <button onClick={saveShipping} disabled={shippingSaving} className="flex-1 h-9 rounded-lg bg-bindu-navy hover:bg-bindu-orange text-white font-bold text-xs disabled:opacity-50 transition-colors">
                    {shippingSaving ? "Saving…" : "Save delivery details"}
                  </button>
                  <button onClick={() => setIsEditingShipping(false)} disabled={shippingSaving} className="h-9 px-3 rounded-lg border border-bindu-border-grey text-bindu-text-muted hover:bg-bindu-light-grey font-bold text-xs transition-colors">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-bindu-light-grey flex items-center justify-center text-bindu-text-muted shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold text-bindu-navy">{order.shippingName}</p>
                    <p className="text-bindu-text-muted font-mono mt-0.5 flex items-center gap-1.5">
                      {order.shippingPhone}
                      <button type="button" onClick={() => copy(order.shippingPhone, "phone")} className="text-bindu-text-muted hover:text-bindu-navy" title="Copy phone">
                        <Copy className="w-3 h-3" />
                      </button>
                    </p>
                    {order.user?.email || order.guestEmail ? (
                      <p className="text-bindu-text-muted text-[11px] truncate flex items-center gap-1.5 mt-1">
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{order.user?.email || order.guestEmail}</span>
                        <span className={cn("text-[9px] px-1.5 rounded font-bold uppercase tracking-wider", order.user?.email ? "bg-bindu-light-grey text-bindu-text-muted" : "bg-bindu-orange/10 text-bindu-orange")}>
                          {order.user?.email ? "User" : "Guest"}
                        </span>
                      </p>
                    ) : (
                      canEditShipping && (
                        <button type="button" onClick={startEditingShipping} className="text-bindu-text-muted hover:text-bindu-navy text-[11px] flex items-center gap-1 mt-1 transition-colors">
                          <Mail className="w-3.5 h-3.5" />
                          <span className="underline decoration-dashed">+ Add customer email</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="p-3 bg-bindu-light-grey rounded-xl border border-bindu-border-grey space-y-1 text-bindu-navy">
                  <p className="font-semibold">{order.shippingAddress}</p>
                  <p className="text-[11px] text-bindu-text-muted">
                    {[order.shippingArea, order.shippingDistrict, order.shippingDivision].filter(Boolean).join(", ")}
                  </p>
                </div>

                {order.note && (
                  <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-800">
                    <strong>Customer note: </strong>{order.note}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={`https://wa.me/${phoneDigits}?text=${encodeURIComponent(`Hi ${order.shippingName}, this is Bindu Premium regarding your order #${order.orderNumber}.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 h-10 sm:h-8 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp
                  </a>
                  <a
                    href={`tel:${order.shippingPhone}`}
                    className="flex items-center justify-center gap-1.5 h-10 sm:h-8 rounded-lg bg-bindu-light-grey hover:bg-bindu-border-grey text-bindu-navy border border-bindu-border-grey font-bold text-xs transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-bindu-text-muted" /> Call
                  </a>
                </div>

                {/* Fraud & delivery intelligence */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-bindu-text-muted">Fraud &amp; delivery check</span>
                    <button
                      type="button"
                      onClick={runFraudCheck}
                      disabled={fraudLoading}
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-bindu-orange hover:text-bindu-navy transition disabled:opacity-50"
                    >
                      <RefreshCw className={cn("w-3 h-3", fraudLoading && "animate-spin")} />
                      {fraudLoading ? "Checking couriers…" : fraud ? "Re-check" : "Run fraud check"}
                    </button>
                  </div>

                  {fraud ? (
                    <FraudReport risk={fraud.risk} networkConfigured={fraud.networkConfigured} compact />
                  ) : customerRisk && customerRisk.totalOrders > 0 ? (
                    <div className={cn("p-3 rounded-xl border text-[11px] space-y-1", RISK_BADGE_CLASS[customerRisk.riskLevel] || RISK_BADGE_CLASS.NEW)}>
                      <div className="flex items-center gap-1.5 font-bold">
                        {customerRisk.riskLevel === "HIGH" ? <AlertTriangle className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                        Our store history
                      </div>
                      <p>
                        <strong>{customerRisk.delivered}</strong> delivered of <strong>{customerRisk.totalOrders}</strong> orders
                        {customerRisk.returnedOrCancelled > 0 && <> · {customerRisk.returnedOrCancelled} cancelled/returned</>}
                      </p>
                      <p className="text-bindu-text-muted">Courier-network check not run yet.</p>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl border border-bindu-border-grey bg-bindu-light-grey text-[11px] text-bindu-text-muted">
                      First order from this number — click “Run fraud check” to look up courier history.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Payment & operations */}
          <div className={cn(cardClass, "p-4 sm:p-5 space-y-4")}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-bindu-navy">Payment &amp; operations</h2>
            <div className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <label className={labelClass}>Payment — {order.paymentMethod}</label>
                <select
                  value={order.paymentStatus}
                  onChange={(e) => updatePaymentStatus(e.target.value)}
                  disabled={loading}
                  className={cn(fieldClass, "font-bold")}
                >
                  <option value="UNPAID">Unpaid</option>
                  {order.paymentStatus === "PARTIAL" && <option value="PARTIAL">Partially paid</option>}
                  <option value="PAID">Paid in full</option>
                  <option value="REFUNDED">Refunded</option>
                </select>
              </div>

              {order.payment && (order.payment.transactionId || order.payment.screenshotUrl) && (
                <div className="p-3 bg-bindu-light-grey rounded-xl border border-bindu-border-grey space-y-2">
                  <p className="text-[10px] font-bold uppercase text-bindu-text-muted">Payment evidence</p>
                  {order.payment.transactionId && (
                    <p className="font-mono text-xs font-bold text-bindu-navy break-all">Trx ID: {order.payment.transactionId}</p>
                  )}
                  {order.payment.screenshotUrl && (
                    <a href={order.payment.screenshotUrl} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={order.payment.screenshotUrl} alt="Payment proof" className="rounded-lg border border-bindu-border-grey max-h-36 w-full object-cover cursor-zoom-in" />
                    </a>
                  )}
                </div>
              )}

              {order.paymentMethod === "COD" && (
                <div className="space-y-2 pt-3 border-t border-bindu-border-grey">
                  <label className={labelClass}>COD verification</label>
                  <button
                    onClick={toggleCodVerified}
                    className={cn(
                      "w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 font-medium text-sm transition-all",
                      codVerified ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-dashed border-bindu-border-grey text-bindu-text-muted hover:border-bindu-navy"
                    )}
                  >
                    <PhoneCall className="h-4 w-4" />
                    {codVerified ? "✓ Verified by call" : "Mark as phone-verified"}
                  </button>
                  <button
                    type="button"
                    onClick={verifyCodViaWhatsApp}
                    className="w-full h-10 sm:h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" /> Verify COD bill on WhatsApp
                  </button>
                  <textarea
                    rows={2}
                    value={codNote}
                    onChange={(e) => setCodNote(e.target.value)}
                    placeholder="Call note, e.g. confirmed, deliver after 6pm…"
                    className={cn(fieldClass, "h-auto py-2 resize-none")}
                  />
                  <button
                    onClick={saveCodNote}
                    disabled={codNoteSaving}
                    className="px-3 py-1 rounded-lg bg-bindu-light-grey hover:bg-bindu-border-grey text-bindu-navy font-bold text-[11px] transition-colors disabled:opacity-50"
                  >
                    {codNoteSaving ? "Saving…" : "Save call note"}
                  </button>
                </div>
              )}

              <div className="space-y-2 pt-3 border-t border-bindu-border-grey">
                <label className={cn(labelClass, "flex items-center gap-1.5")}>
                  <Tag className="h-3 w-3" /> Order tags
                </label>
                <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                  {tags.map((t) => (
                    <span key={t} className="flex items-center gap-1 bg-bindu-light-grey text-bindu-navy text-xs px-2.5 py-1 rounded-full">
                      {t}
                      <button onClick={() => removeTag(t)} className="hover:text-bindu-red" aria-label={`Remove tag ${t}`}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {tags.length === 0 && <span className="text-xs text-bindu-text-muted">No tags yet</span>}
                </div>
                <div className="flex gap-2">
                  <input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addTag()}
                    placeholder="vip, gift, urgent…"
                    className={cn(fieldClass, "flex-1 h-8")}
                  />
                  <button onClick={addTag} className="px-3 h-10 sm:h-8 rounded-lg bg-bindu-navy hover:bg-bindu-orange text-white font-bold text-xs transition-colors shrink-0">
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Activity log */}
          <div className={cn(cardClass, "p-4 sm:p-5 space-y-4")}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-bindu-navy">Activity log</h2>
            {order.statusLogs?.length ? (
              <div className="space-y-3 relative before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-bindu-border-grey">
                {order.statusLogs.map((log: any) => (
                  <div key={log.id} className="relative pl-7 text-xs">
                    <div className="absolute left-1.5 top-1 w-2.5 h-2.5 rounded-full bg-bindu-navy ring-4 ring-white" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-bindu-navy">{log.status}</span>
                      <span className="text-[10px] text-bindu-text-muted font-mono">
                        {new Date(log.createdAt).toLocaleDateString()}{" "}
                        {new Date(log.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    {log.note && <p className="text-bindu-text-muted text-[11px] mt-0.5 leading-relaxed">{log.note}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-bindu-text-muted">No status history yet.</p>
            )}
          </div>
        </div>
      </div>

      <OrderItemsEditorModal
        order={order}
        isOpen={isEditingItems}
        onClose={() => setIsEditingItems(false)}
        onSaved={() => {
          router.refresh()
        }}
      />

      <ApplyDiscountModal
        isOpen={isApplyingDiscount}
        onClose={() => setIsApplyingDiscount(false)}
        order={order}
        onDiscountApplied={(updatedOrder) => {
          setOrder(updatedOrder)
          router.refresh()
        }}
      />
    </div>
  )
}
