"use client"

import { useState, useEffect } from "react"
import { dhakaDate, dhakaStartOfDay } from "@/lib/dhaka"
import Image from "next/image"
import { useCartStore } from "@/store/useCartStore"
import { useRouter } from "next/navigation"
import {
  Loader2,
  Tag,
  Gift,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Check,
  ShieldCheck,
  Star,
  Wallet,
  Calendar,
  Edit2,
  Truck,
  Sparkles,
  CreditCard,
  Lock,
  ArrowRight,
  Zap,
  PhoneCall
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { trackAddPaymentInfo } from "@/lib/analytics"
import { BD_GEO } from "@/lib/bd-geo"

type CheckoutField = {
  id: string
  label: string
  placeholder: string | null
  type: string
  options: string[]
  isRequired: boolean
  step: number
  sortOrder: number
}

type ShippingZone = { districts: string; charge: number; freeShippingAbove: number | null }

function resolveZoneRate(
  district: string,
  zones: ShippingZone[],
  fallback: number,
): { rate: number; freeAbove: number | null } {
  if (!district) return { rate: fallback, freeAbove: null }
  const matched = zones.find(z =>
    z.districts.split(",").map(d => d.trim().toLowerCase()).includes(district.trim().toLowerCase()),
  )
  return matched ? { rate: matched.charge, freeAbove: matched.freeShippingAbove } : { rate: fallback, freeAbove: null }
}

export default function CheckoutForm({
  freeShippingThreshold = null,
  shippingChargeAmount = 60,
  shippingZones = [],
  enabledPaymentMethods = ["COD", "BKASH", "NAGAD"],
  taxEnabled = false,
  taxRate = 0,
  taxLabel = "VAT",
  giftWrapEnabled = false,
  giftWrapCharge = 50,
  checkoutFields = [],
  loyaltyBalance = 0,
  loyaltyMaxDiscount = 0,
  storeCreditBalance = 0,
  userId,
  userEmail = "",
  bkashMerchantNumber = "",
  exchangeWindowDays = 7,
  nagadMerchantNumber = "",
  hasBkashGateway = true,
  hasNagadGateway = true,
}: {
  exchangeWindowDays?: number
  freeShippingThreshold?: number | null
  shippingChargeAmount?: number
  shippingZones?: ShippingZone[]
  enabledPaymentMethods?: string[]
  taxEnabled?: boolean
  taxRate?: number
  taxLabel?: string
  giftWrapEnabled?: boolean
  giftWrapCharge?: number
  checkoutFields?: CheckoutField[]
  loyaltyBalance?: number
  loyaltyMaxDiscount?: number
  storeCreditBalance?: number
  userId?: string
  userEmail?: string
  bkashMerchantNumber?: string
  nagadMerchantNumber?: string
  hasBkashGateway?: boolean
  hasNagadGateway?: boolean
}) {
  const { items, clearCart, appliedCoupon: storeCoupon, setAppliedCoupon: setStoreCoupon } = useCartStore()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [stockIssues, setStockIssues] = useState<string[]>([])

  useEffect(() => {
    if (!items.length) return
    import("@/app/(store)/checkout/actions").then(m => {
      m.validateCartStock(items.map(i => ({ variantId: i.variantId, quantity: i.quantity, name: i.name, size: i.size })))
        .then(setStockIssues)
        .catch(() => {})
    })
  }, [items])

  // ── 2-Step Modern Accordion State ──
  const [activeStep, setActiveStep] = useState<1 | 2>(1)
  const [step1Completed, setStep1Completed] = useState(false)

  // ── Address ──
  const [address, setAddress] = useState({
    name: "", phone: "", division: "", district: "", area: "", fullAddress: "",
  })
  const [guestEmail, setGuestEmail] = useState(userEmail)
  const [savedAddresses, setSavedAddresses] = useState<any[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)

  // ── Account creation ──
  const [createAccount, setCreateAccount] = useState(false)
  const [accountPassword, setAccountPassword] = useState("")

  // ── Payment ──
  const [paymentMethod, setPaymentMethod] = useState(
    enabledPaymentMethods.includes("COD") ? "COD" : enabledPaymentMethods[0] || "COD",
  )

  // ── Manual payment (bKash/Nagad without a gateway) ──
  const [manualTrxId, setManualTrxId] = useState("")
  const [manualScreenshot, setManualScreenshot] = useState<File | null>(null)
  const [manualScreenshotUrl, setManualScreenshotUrl] = useState("")
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false)
  const isManualBkash = paymentMethod === "BKASH" && !hasBkashGateway && !!bkashMerchantNumber
  const isManualNagad = paymentMethod === "NAGAD" && !hasNagadGateway && !!nagadMerchantNumber
  const isManualPayment = isManualBkash || isManualNagad

  async function uploadScreenshot(file: File): Promise<string> {
    const fd = new FormData()
    fd.append("file", file)
    const res = await fetch("/api/store/upload-payment-screenshot", { method: "POST", body: fd })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || "Screenshot upload failed")
    return data.url
  }

  // ── Gift card ──
  const [gcCode, setGcCode] = useState("")
  const [appliedGC, setAppliedGC] = useState<{ code: string; balance: number } | null>(null)
  const [gcError, setGcError] = useState("")
  const [gcLoading, setGcLoading] = useState(false)

  // ── Delivery Speed ──
  const [deliverySpeed, setDeliverySpeed] = useState<"STANDARD" | "EXPRESS_RUSH">("STANDARD")

  // ── Extras & Discounts ──
  const [orderNote, setOrderNote] = useState("")
  const [giftWrap, setGiftWrap] = useState(false)
  const [giftMessage, setGiftMessage] = useState("")
  const [redeemPoints, setRedeemPoints] = useState(false)
  const [pointsToRedeem, setPointsToRedeem] = useState(0)
  const [redeemCredit, setRedeemCredit] = useState(false)
  const [creditToRedeem, setCreditToRedeem] = useState(0)
  const [customFields, setCustomFields] = useState<Record<string, string>>({})
  const [couponCode, setCouponCode] = useState("")
  const [appliedCoupon, setAppliedCoupon] = useState<{
    couponId: string; couponCode: string; discount: number; message: string; freeShipping?: boolean
  } | null>(null)
  const [couponError, setCouponError] = useState("")
  const [couponLoading, setCouponLoading] = useState(false)
  const [showCoupon, setShowCoupon] = useState(false)
  const [showExtras, setShowExtras] = useState(false)
  const [deliveryDate, setDeliveryDate] = useState("")
  const [referralCode, setReferralCode] = useState("")

  // ── Pre-populate coupon from cart store ──
  useEffect(() => {
    if (storeCoupon) {
      setAppliedCoupon(storeCoupon)
      setCouponCode(storeCoupon.couponCode)
    }
  }, [storeCoupon])

  // ── Load saved addresses for logged-in users ──
  useEffect(() => {
    if (!userId) return
    fetch("/api/user/addresses")
      .then(r => r.json())
      .then(d => {
        const addrs = d.addresses || []
        if (!addrs.length) return
        setSavedAddresses(addrs)
        const def = addrs.find((a: any) => a.isDefault) || addrs[0]
        setSelectedAddressId(def.id)
        setAddress({ name: def.fullName, phone: def.phone, division: def.division, district: def.district, area: def.area, fullAddress: def.address })
      })
      .catch(() => {})
  }, [userId])

  // ── Pricing calculations ──
  const subtotal = items.reduce((acc, i) => acc + i.price * i.quantity, 0)
  const { rate: zoneRate, freeAbove: zoneFreeAbove } = resolveZoneRate(address.district, shippingZones, shippingChargeAmount)
  const effectiveFreeThreshold: number | null = zoneFreeAbove ?? freeShippingThreshold
  const baseShippingCharge = (effectiveFreeThreshold !== null && subtotal >= effectiveFreeThreshold) || appliedCoupon?.freeShipping ? 0 : zoneRate
  const expressSurcharge = deliverySpeed === "EXPRESS_RUSH" ? 100 : 0
  const shippingCharge = baseShippingCharge + expressSurcharge
  const taxAmount = taxEnabled ? Math.round((subtotal * taxRate) / 100) : 0
  const giftWrapAmount = giftWrap ? giftWrapCharge : 0
  const loyaltyDiscount = redeemPoints ? Math.min(pointsToRedeem, loyaltyMaxDiscount) : 0
  const creditDiscount = redeemCredit ? Math.min(creditToRedeem, storeCreditBalance) : 0
  const couponDiscount = appliedCoupon?.discount ?? 0
  const preGiftCardTotal = Math.max(0, subtotal + shippingCharge + taxAmount + giftWrapAmount - loyaltyDiscount - creditDiscount - couponDiscount)
  const gcDiscount = appliedGC ? Math.min(appliedGC.balance, preGiftCardTotal) : 0
  const total = Math.max(0, preGiftCardTotal - gcDiscount)

  const minDeliveryDate = dhakaDate(dhakaStartOfDay(new Date(), 1))
  const maxDeliveryDate = dhakaDate(dhakaStartOfDay(new Date(), 8))

  // ── Validation ──
  const step1Valid = !!(
    address.name.trim() &&
    address.phone.replace(/\D/g, "").length >= 11 &&
    address.district &&
    address.area &&
    address.fullAddress.trim() &&
    (!createAccount || accountPassword.length >= 8)
  )

  const handleContinueToPayment = () => {
    if (!step1Valid) return
    setStep1Completed(true)
    setActiveStep(2)
  }

  // ── Coupon Apply ──
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return
    setCouponLoading(true)
    setCouponError("")
    try {
      const res = await fetch("/api/store/apply-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode, items }),
      })
      const data = await res.json()
      if (!res.ok) {
        setCouponError(data.error)
        setAppliedCoupon(null)
        setStoreCoupon(null)
      } else {
        setAppliedCoupon(data)
        setStoreCoupon(data)
      }
    } catch {
      setCouponError("Failed to apply coupon")
    } finally {
      setCouponLoading(false)
    }
  }

  // ── Gift card apply ──
  const handleApplyGC = async () => {
    const code = gcCode.trim().toUpperCase()
    if (!code) return
    setGcLoading(true)
    setGcError("")
    try {
      const res = await fetch("/api/store/gift-card/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setGcError(data.error || "Invalid gift card")
        setAppliedGC(null)
      } else {
        setAppliedGC({ code: data.code, balance: Number(data.balance) })
      }
    } catch {
      setGcError("Failed to check gift card")
    } finally {
      setGcLoading(false)
    }
  }

  // ── Place Order ──
  const handlePlaceOrder = async () => {
    if (isManualPayment && !manualTrxId.trim()) {
      alert("Please enter your payment transaction ID")
      return
    }
    setLoading(true)
    trackAddPaymentInfo(total)

    try {
      let screenshotUrl = manualScreenshotUrl
      if (isManualPayment && manualScreenshot && !screenshotUrl) {
        setUploadingScreenshot(true)
        try {
          screenshotUrl = await uploadScreenshot(manualScreenshot)
          setManualScreenshotUrl(screenshotUrl)
        } finally {
          setUploadingScreenshot(false)
        }
      }

      const orderRes = await fetch("/api/store/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          address,
          paymentMethod,
          subtotal,
          shippingCharge,
          total,
          note: orderNote || null,
          giftWrap,
          giftMessage: giftWrap ? giftMessage : null,
          giftWrapCharge: giftWrapAmount,
          isGuest: !userId,
          guestEmail: guestEmail || null,
          userId: userId || null,
          loyaltyPointsRedeemed: redeemPoints ? Math.min(pointsToRedeem * 100, loyaltyBalance) : 0,
          loyaltyDiscount,
          storeCreditRedeemed: redeemCredit ? creditDiscount : 0,
          customFields: Object.keys(customFields).length > 0 ? customFields : null,
          couponId: appliedCoupon?.couponId || null,
          couponDiscount,
          giftCardCode: appliedGC?.code || null,
          giftCardDiscount: gcDiscount,
          manualTrxId: isManualPayment ? manualTrxId.trim() : null,
          manualScreenshotUrl: isManualPayment ? screenshotUrl || null : null,
          deliveryDate: deliveryDate || null,
          referralCode: referralCode.trim() || null,
          deliverySpeed,
          expressCharge: expressSurcharge,
          createAccount: !userId && createAccount,
          accountPassword: !userId && createAccount ? accountPassword : undefined,
        }),
      })

      const orderData = await orderRes.json()
      if (!orderRes.ok) throw new Error(orderData.error)

      if (isManualPayment) {
        // Order placed; admin verifies the transaction ID before confirming.
        clearCart()
        router.push(`/order/${orderData.orderId}?placed=1`)
      } else if (paymentMethod === "BKASH") {
        const r = await fetch("/api/payments/bkash/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: orderData.orderId })
        })
        const d = await r.json()
        if (!r.ok) throw new Error(d.error)
        clearCart()
        window.location.href = d.bkashURL
      } else if (paymentMethod === "NAGAD") {
        const r = await fetch("/api/payments/nagad/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: orderData.orderId })
        })
        const d = await r.json()
        if (!r.ok) throw new Error(d.error)
        clearCart()
        window.location.href = d.nagadURL
      } else if (paymentMethod === "SSLCOMMERZ") {
        const r = await fetch("/api/payments/sslcommerz/init", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: orderData.orderId })
        })
        const d = await r.json()
        if (!r.ok) throw new Error(d.error)
        clearCart()
        window.location.href = d.GatewayPageURL
      } else if (paymentMethod === "UDDOKTAPAY") {
        const r = await fetch("/api/payments/uddoktapay/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: orderData.orderId })
        })
        const d = await r.json()
        if (!r.ok) throw new Error(d.error)
        clearCart()
        window.location.href = d.payment_url
      } else {
        clearCart()
        const params = new URLSearchParams({ placed: "1" })
        if (orderData.accountCreated) params.set("account_created", "1")
        router.push(`/order/${orderData.orderId}?${params.toString()}`)
      }
    } catch (error: any) {
      alert("Failed to place order: " + error.message)
      setLoading(false)
    }
  }

  // ── Empty Cart View ──
  if (items.length === 0) {
    return (
      <div className="text-center py-20 bg-white border border-bindu-border-grey rounded-xl shadow-sm max-w-xl mx-auto my-12">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
          <Truck className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-serif font-bold text-bindu-navy mb-2">Your Bag is Empty</h2>
        <p className="text-xs text-bindu-text-muted mb-6">Discover our latest luxury panjabis, polos and bespoke shirts.</p>
        <button
          onClick={() => router.push("/shop")}
          className="px-8 py-4 bg-bindu-navy hover:bg-bindu-orange text-white font-bold text-xs uppercase tracking-widest transition-colors rounded"
        >
          Explore Collection
        </button>
      </div>
    )
  }

  const inputCls = "w-full bg-[#FAF9F6] border border-bindu-border-grey focus:border-bindu-navy focus:bg-white px-4 py-3 text-xs sm:text-sm text-bindu-navy outline-none transition-all rounded"
  const selectCls = `${inputCls} [&>option]:bg-white [&>option]:text-bindu-navy`

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start pb-20">

      {/* ── LEFT: 2-STEP STREAMLINED CHECKOUT ── */}
      <div className="w-full lg:w-[58%] space-y-4">
        
        {/* STEP 1: CONTACT & DELIVERY DETAILS */}
        <div className={`bg-white border rounded-xl overflow-hidden transition-all duration-300 shadow-sm ${
          activeStep === 1 ? "border-bindu-navy ring-1 ring-bindu-navy" : "border-bindu-border-grey"
        }`}>
          {/* Step Header */}
          <div
            onClick={() => setActiveStep(1)}
            className="w-full flex items-center justify-between px-6 py-4 border-b border-slate-100 cursor-pointer bg-slate-50/50 hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                step1Completed && activeStep !== 1
                  ? "bg-emerald-600 text-white"
                  : "bg-bindu-navy text-white"
              }`}>
                {step1Completed && activeStep !== 1 ? <Check className="w-4 h-4" /> : "1"}
              </div>
              <div>
                <span className="font-serif font-bold text-sm text-bindu-navy block">
                  Contact & Delivery Details
                </span>
                {step1Completed && activeStep !== 1 && (
                  <span className="text-[11px] text-slate-500 font-medium">
                    {address.name} • {address.phone} • {address.area}, {address.district}
                  </span>
                )}
              </div>
            </div>

            {step1Completed && activeStep !== 1 && (
              <span className="text-xs font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1">
                <Edit2 className="w-3.5 h-3.5" /> Edit
              </span>
            )}
          </div>

          {/* Step 1 Body */}
          {activeStep === 1 && (
            <div className="p-6 space-y-4 animate-in fade-in duration-200">
              
              {/* Saved Address Chips */}
              {savedAddresses.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Saved:</span>
                  {savedAddresses.map((a: any) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(a.id)
                        setAddress({ name: a.fullName, phone: a.phone, division: a.division, district: a.district, area: a.area, fullAddress: a.address })
                      }}
                      className={`text-xs px-3 py-1 rounded border transition-all ${
                        selectedAddressId === a.id
                          ? "border-amber-500 bg-amber-50 text-amber-900 font-bold shadow-xs"
                          : "border-slate-200 text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {a.label || a.fullName}
                    </button>
                  ))}
                </div>
              )}

              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Full Name *</label>
                  <input
                    required
                    value={address.name}
                    onChange={e => setAddress({ ...address, name: e.target.value })}
                    className={inputCls}
                    placeholder="Your Full Name"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Mobile Phone (11 Digits) *</label>
                  <input
                    required
                    type="tel"
                    value={address.phone}
                    onChange={e => setAddress({ ...address, phone: e.target.value })}
                    className={`${inputCls} font-mono`}
                    placeholder="017XXXXXXXX"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Email (for order invoice & tracking) *</label>
                <input
                  type="email"
                  value={guestEmail}
                  onChange={e => setGuestEmail(e.target.value)}
                  className={inputCls}
                  placeholder="you@example.com"
                />
              </div>

              {/* Division / District / Thana */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Division *</label>
                  <select
                    required
                    value={address.division}
                    onChange={e => setAddress({ ...address, division: e.target.value, district: "", area: "" })}
                    className={selectCls}
                  >
                    <option value="">Select Division</option>
                    {BD_GEO.map(div => <option key={div.name} value={div.name}>{div.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">District *</label>
                  <select
                    required
                    value={address.district}
                    onChange={e => setAddress({ ...address, district: e.target.value, area: "" })}
                    className={selectCls}
                    disabled={!address.division}
                  >
                    <option value="">Select District</option>
                    {(BD_GEO.find(d => d.name === address.division)?.districts ?? []).map(d => <option key={d.name} value={d.name}>{d.name}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Upazila / Thana *</label>
                  <select
                    required
                    value={address.area}
                    onChange={e => setAddress({ ...address, area: e.target.value })}
                    className={selectCls}
                    disabled={!address.district}
                  >
                    <option value="">Select Thana</option>
                    {(BD_GEO.find(d => d.name === address.division)?.districts.find(d => d.name === address.district)?.upazilas ?? []).map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              {/* Full Street Address */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Full Delivery Address *</label>
                <textarea
                  required
                  rows={2}
                  value={address.fullAddress}
                  onChange={e => setAddress({ ...address, fullAddress: e.target.value })}
                  className={`${inputCls} resize-none`}
                  placeholder="House/Apartment #, Road/Sector, Area landmark..."
                />
              </div>

              {/* Delivery Speed Selector */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block">
                  Delivery Speed & Logistics
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={`p-3.5 border rounded-lg cursor-pointer transition-all flex flex-col justify-between ${
                    deliverySpeed === "STANDARD" ? "border-amber-500 bg-amber-50/50 shadow-xs ring-1 ring-amber-500" : "border-slate-200 hover:border-slate-300"
                  }`}>
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="deliverySpeed"
                        checked={deliverySpeed === "STANDARD"}
                        onChange={() => setDeliverySpeed("STANDARD")}
                        className="w-4 h-4 mt-0.5 accent-bindu-navy"
                      />
                      <div>
                        <p className="text-xs font-bold text-bindu-navy uppercase tracking-wide">Standard Nationwide</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">2 – 4 Business Days (Steadfast)</p>
                      </div>
                    </div>
                    <div className="mt-2 text-right">
                      <span className="text-xs font-mono font-bold text-bindu-navy">
                        {baseShippingCharge === 0 ? <span className="text-emerald-700 font-bold uppercase text-[10px]">Free</span> : `৳${baseShippingCharge}`}
                      </span>
                    </div>
                  </label>

                  <label className={`p-3.5 border rounded-lg cursor-pointer transition-all flex flex-col justify-between ${
                    deliverySpeed === "EXPRESS_RUSH" ? "border-amber-500 bg-amber-50/50 shadow-xs ring-1 ring-amber-500" : "border-slate-200 hover:border-slate-300"
                  }`}>
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="deliverySpeed"
                        checked={deliverySpeed === "EXPRESS_RUSH"}
                        onChange={() => setDeliverySpeed("EXPRESS_RUSH")}
                        className="w-4 h-4 mt-0.5 accent-bindu-navy"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-bindu-navy uppercase tracking-wide">Dhaka Express Rush</p>
                          <span className="text-[8px] bg-bindu-navy text-white px-1.5 py-0.2 uppercase font-black rounded">24-Hr</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">Priority Same-Day Warehouse Dispatch</p>
                      </div>
                    </div>
                    <div className="mt-2 text-right">
                      <span className="text-xs font-mono font-bold text-bindu-navy">
                        ৳{baseShippingCharge + 100} <span className="text-[10px] text-slate-400 font-normal">(+৳100)</span>
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Continue to Step 2 Button */}
              <Button
                type="button"
                onClick={handleContinueToPayment}
                disabled={!step1Valid}
                className="w-full bg-bindu-navy hover:bg-bindu-orange text-white font-bold uppercase tracking-widest text-xs py-6 shadow-md transition-all rounded"
              >
                Continue to Payment Method →
              </Button>
            </div>
          )}
        </div>

        {/* STEP 2: INSTANT PAYMENT & ORDER CONFIRMATION */}
        <div className={`bg-white border rounded-xl overflow-hidden transition-all duration-300 shadow-sm ${
          activeStep === 2 ? "border-bindu-navy ring-1 ring-bindu-navy" : "border-bindu-border-grey"
        }`}>
          {/* Step Header */}
          <div
            onClick={() => step1Completed && setActiveStep(2)}
            className={`w-full flex items-center justify-between px-6 py-4 border-b border-slate-100 ${
              step1Completed ? "cursor-pointer bg-slate-50/50 hover:bg-slate-50" : "cursor-not-allowed opacity-60"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-bindu-navy text-white flex items-center justify-center text-xs font-bold">
                2
              </div>
              <span className="font-serif font-bold text-sm text-bindu-navy block">
                Payment & Order Placement
              </span>
            </div>
          </div>

          {/* Step 2 Body */}
          {activeStep === 2 && (
            <div className="p-6 space-y-6 animate-in fade-in duration-200">
              
              {/* Payment Methods Cards */}
              <div className="space-y-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block">
                  Select Payment Option
                </label>

                {/* Option 1: Cash on Delivery (COD) */}
                {enabledPaymentMethods.includes("COD") && (
                  <label className={`p-4 border rounded-xl cursor-pointer transition-all flex items-start gap-3.5 ${
                    paymentMethod === "COD" ? "border-amber-500 bg-amber-50/50 ring-1 ring-amber-500 shadow-sm" : "border-slate-200 hover:border-slate-300"
                  }`}>
                    <input
                      type="radio"
                      name="pay"
                      value="COD"
                      checked={paymentMethod === "COD"}
                      onChange={() => setPaymentMethod("COD")}
                      className="w-4 h-4 mt-0.5 accent-bindu-navy"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-bold text-sm text-bindu-navy">Cash on Delivery (COD)</span>
                        <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded font-mono">Standard</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">Pay in cash directly to the courier rider upon receiving your parcel.</p>
                    </div>
                  </label>
                )}

                {/* Option 2: bKash Direct */}
                {enabledPaymentMethods.includes("BKASH") && (
                  <div>
                  <label className={`p-4 border rounded-xl cursor-pointer transition-all flex items-center gap-3.5 ${
                    paymentMethod === "BKASH" ? "border-pink-500 bg-pink-50/50 ring-1 ring-pink-500 shadow-sm" : "border-slate-200 hover:border-slate-300"
                  }`}>
                    <input
                      type="radio"
                      name="pay"
                      value="BKASH"
                      checked={paymentMethod === "BKASH"}
                      onChange={() => setPaymentMethod("BKASH")}
                      className="w-4 h-4 accent-pink-600"
                    />
                    <div className="flex-1 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-serif font-bold text-sm text-bindu-navy">bKash Online Payment</span>
                          <span className="text-[9px] bg-[#E2136E] text-white px-2 py-0.5 font-bold uppercase rounded font-mono">1-Click</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{!hasBkashGateway && bkashMerchantNumber ? "Send money, then enter your transaction ID" : "Instant checkout with bKash gateway"}</p>
                      </div>
                    </div>
                  </label>
                  {isManualBkash && (
                    <ManualPaymentForm
                      method="bKash"
                      merchantNumber={bkashMerchantNumber}
                      amount={total}
                      trxId={manualTrxId}
                      setTrxId={setManualTrxId}
                      screenshot={manualScreenshot}
                      setScreenshot={(f) => { setManualScreenshot(f); setManualScreenshotUrl("") }}
                      uploading={uploadingScreenshot}
                      uploadedUrl={manualScreenshotUrl}
                    />
                  )}
                  </div>
                )}

                {/* Option 3: Nagad Direct */}
                {enabledPaymentMethods.includes("NAGAD") && (
                  <div>
                  <label className={`p-4 border rounded-xl cursor-pointer transition-all flex items-center gap-3.5 ${
                    paymentMethod === "NAGAD" ? "border-orange-500 bg-orange-50/50 ring-1 ring-orange-500 shadow-sm" : "border-slate-200 hover:border-slate-300"
                  }`}>
                    <input
                      type="radio"
                      name="pay"
                      value="NAGAD"
                      checked={paymentMethod === "NAGAD"}
                      onChange={() => setPaymentMethod("NAGAD")}
                      className="w-4 h-4 accent-orange-600"
                    />
                    <div className="flex-1 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-serif font-bold text-sm text-bindu-navy">Nagad Payment</span>
                          <span className="text-[9px] bg-[#F7931E] text-white px-2 py-0.5 font-bold uppercase rounded font-mono">Fast</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{!hasNagadGateway && nagadMerchantNumber ? "Send money, then enter your transaction ID" : "Instant checkout with Nagad wallet"}</p>
                      </div>
                    </div>
                  </label>
                  {isManualNagad && (
                    <ManualPaymentForm
                      method="Nagad"
                      merchantNumber={nagadMerchantNumber}
                      amount={total}
                      trxId={manualTrxId}
                      setTrxId={setManualTrxId}
                      screenshot={manualScreenshot}
                      setScreenshot={(f) => { setManualScreenshot(f); setManualScreenshotUrl("") }}
                      uploading={uploadingScreenshot}
                      uploadedUrl={manualScreenshotUrl}
                    />
                  )}
                  </div>
                )}

                {/* Option 4: SSLCommerz / Cards */}
                {enabledPaymentMethods.includes("SSLCOMMERZ") && (
                  <label className={`p-4 border rounded-xl cursor-pointer transition-all flex items-center gap-3.5 ${
                    paymentMethod === "SSLCOMMERZ" ? "border-blue-500 bg-blue-50/50 ring-1 ring-blue-500 shadow-sm" : "border-slate-200 hover:border-slate-300"
                  }`}>
                    <input
                      type="radio"
                      name="pay"
                      value="SSLCOMMERZ"
                      checked={paymentMethod === "SSLCOMMERZ"}
                      onChange={() => setPaymentMethod("SSLCOMMERZ")}
                      className="w-4 h-4 accent-blue-600"
                    />
                    <div className="flex-1 flex items-center justify-between">
                      <div>
                        <span className="font-serif font-bold text-sm text-bindu-navy">Credit / Debit Cards & Net Banking</span>
                        <p className="text-xs text-slate-500 mt-0.5">Visa, Mastercard, Amex, City Bank, DBBL</p>
                      </div>
                    </div>
                  </label>
                )}
              </div>

              {/* Promo Code & Extras Drawer */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-bindu-navy uppercase tracking-wider flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-amber-600" /> Have a Promo / Gift Voucher Code?
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCoupon(!showCoupon)}
                    className="text-xs text-amber-700 font-bold hover:underline"
                  >
                    {showCoupon ? "Hide" : "Enter Code"}
                  </button>
                </div>

                {showCoupon && (
                  <div className="pt-2">
                    {!appliedCoupon ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={couponCode}
                          onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponError("") }}
                          placeholder="e.g. BINDU-GIFT-EID2026-VIP"
                          className={`${inputCls} flex-1 font-mono uppercase`}
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          disabled={couponLoading || !couponCode.trim()}
                          className="px-5 py-2.5 bg-bindu-navy text-white text-xs font-bold uppercase tracking-wider rounded disabled:opacity-50"
                        >
                          {couponLoading ? "..." : "Apply"}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between bg-emerald-50 border border-emerald-300 p-3 rounded">
                        <div>
                          <p className="font-bold text-xs text-emerald-900">{appliedCoupon.couponCode} Applied</p>
                          <p className="text-[11px] text-emerald-700">{appliedCoupon.message}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => { setAppliedCoupon(null); setCouponCode(""); setStoreCoupon(null) }}
                          className="text-xs font-bold text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                    {couponError && <p className="text-xs text-rose-600 mt-1">{couponError}</p>}
                  </div>
                )}
              </div>

              {/* Gift card */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <span className="text-xs font-bold text-bindu-navy uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-bindu-orange" /> Have a Gift Card?
                </span>
                {appliedGC ? (
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-300 p-3 rounded">
                    <div>
                      <p className="font-bold text-xs text-emerald-900 font-mono">{appliedGC.code}</p>
                      <p className="text-[11px] text-emerald-700">৳{appliedGC.balance.toLocaleString()} available · ৳{gcDiscount.toLocaleString()} applied</p>
                    </div>
                    <button type="button" onClick={() => { setAppliedGC(null); setGcCode("") }} className="text-xs font-bold text-rose-600 hover:underline">Remove</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={gcCode}
                      onChange={e => { setGcCode(e.target.value.toUpperCase()); setGcError("") }}
                      placeholder="Gift card code"
                      className={`${inputCls} flex-1 font-mono uppercase`}
                    />
                    <button type="button" onClick={handleApplyGC} disabled={gcLoading || !gcCode.trim()} className="px-5 py-2.5 bg-bindu-navy text-white text-xs font-bold uppercase tracking-wider rounded disabled:opacity-50">
                      {gcLoading ? "..." : "Apply"}
                    </button>
                  </div>
                )}
                {gcError && <p className="text-xs text-rose-600">{gcError}</p>}
              </div>

              {/* Place Order CTA Button */}
              <Button
                onClick={handlePlaceOrder}
                disabled={loading || stockIssues.length > 0}
                className="w-full bg-bindu-navy hover:bg-bindu-orange text-white font-bold uppercase tracking-widest text-xs py-7 shadow-xl rounded transition-all"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Confirming & Processing Order...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-400" />
                    Place Order & Confirm (৳{total.toLocaleString()})
                  </span>
                )}
              </Button>

              {/* Trust Badges */}
              <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-slate-500 pt-2 border-t border-slate-100">
                <div className="flex flex-col items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>{exchangeWindowDays}-Day Size Guarantee</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Truck className="w-4 h-4 text-blue-600" />
                  <span>Steadfast Tracked</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>100% Genuine Cotton</span>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* ── RIGHT: STICKY ORDER SUMMARY ── */}
      <div className="w-full lg:w-[42%] lg:sticky lg:top-24 space-y-4">
        <div className="bg-white border border-bindu-border-grey p-6 rounded-xl shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-serif font-bold text-base text-bindu-navy">Order Summary</h3>
            <span className="text-xs font-mono text-slate-500">{items.reduce((a, b) => a + b.quantity, 0)} Items</span>
          </div>

          {/* Items List */}
          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {items.map(item => (
              <div key={item.variantId} className="flex gap-3 items-center">
                <div className="relative h-14 w-12 bg-slate-100 rounded overflow-hidden shrink-0 border border-slate-200">
                  <Image src={item.image || "/placeholder.svg"} alt={item.name} fill sizes="48px" className="object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-bindu-navy line-clamp-1">{item.name}</p>
                  <p className="text-[11px] text-slate-500">Size: {item.size} • Qty: {item.quantity}</p>
                </div>
                <span className="font-mono font-bold text-xs text-bindu-navy">
                  ৳{(item.price * item.quantity).toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          {/* Breakdown */}
          <div className="border-t border-slate-100 pt-4 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-mono font-semibold">৳{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping ({deliverySpeed === "EXPRESS_RUSH" ? "24h Express" : "Standard"}):</span>
              <span className="font-mono font-semibold">
                {shippingCharge === 0 ? <span className="text-emerald-700 font-bold">FREE</span> : `৳${shippingCharge}`}
              </span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Coupon ({appliedCoupon?.couponCode}):</span>
                <span className="font-mono">-৳{couponDiscount.toLocaleString()}</span>
              </div>
            )}
            {gcDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Gift Card:</span>
                <span className="font-mono">-৳{gcDiscount.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between font-serif font-bold text-lg text-bindu-navy border-t border-slate-200 pt-3">
              <span>Total Payable:</span>
              <span>৳{total.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}

function ManualPaymentForm({
  method, merchantNumber, amount, trxId, setTrxId, screenshot, setScreenshot, uploading, uploadedUrl,
}: {
  method: string
  merchantNumber: string
  amount: number
  trxId: string
  setTrxId: (v: string) => void
  screenshot: File | null
  setScreenshot: (f: File | null) => void
  uploading: boolean
  uploadedUrl: string
}) {
  return (
    <div className="mt-2 p-4 border border-slate-200 rounded-xl bg-white space-y-4">
      <div className="bg-pink-50 border border-pink-200 rounded-lg p-3 text-xs text-pink-800 space-y-1">
        <p className="font-bold">How to pay via {method}:</p>
        <ol className="list-decimal list-inside space-y-1">
          <li>Open your {method} app and choose <strong>Send Money</strong></li>
          <li>Send <strong>৳{amount.toLocaleString()}</strong> to <strong>{merchantNumber}</strong></li>
          <li>Copy the Transaction ID from the confirmation screen</li>
          <li>Paste it below (attach a screenshot if you can)</li>
        </ol>
      </div>

      <div className="flex items-center justify-between bg-bindu-light-grey rounded-lg px-4 py-3">
        <span className="text-[11px] text-bindu-text-muted uppercase tracking-widest font-bold">{method} Number</span>
        <span className="font-mono font-bold text-bindu-navy text-base select-all">{merchantNumber}</span>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-widest text-bindu-text-muted">
          Transaction ID <span className="text-bindu-red">*</span>
        </label>
        <input
          type="text"
          value={trxId}
          onChange={(e) => setTrxId(e.target.value)}
          placeholder="e.g. 8N7A3K2X1M"
          className="w-full bg-[#FAF9F6] border border-bindu-border-grey focus:border-bindu-navy rounded px-4 py-3 text-base sm:text-sm outline-none font-mono"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-widest text-bindu-text-muted">
          Payment Screenshot <span className="text-[10px] font-normal normal-case">(optional, recommended)</span>
        </label>
        {uploadedUrl ? (
          <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded px-3 py-2">
            <span>✓ Screenshot uploaded</span>
            <button type="button" onClick={() => setScreenshot(null)} className="underline">change</button>
          </div>
        ) : (
          <label className={`flex flex-col items-center justify-center gap-1 border-2 border-dashed rounded-lg py-4 cursor-pointer transition-colors ${screenshot ? "border-bindu-orange bg-bindu-orange/5" : "border-bindu-border-grey hover:border-bindu-orange"}`}>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setScreenshot(e.target.files?.[0] || null)} />
            <p className="text-xs text-bindu-text-muted">{screenshot ? screenshot.name : "Tap to attach screenshot"}</p>
          </label>
        )}
        {uploading && <p className="text-xs text-bindu-text-muted animate-pulse">Uploading screenshot…</p>}
      </div>
    </div>
  )
}
