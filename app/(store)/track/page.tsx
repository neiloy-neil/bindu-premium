"use client"

import React, { useState, useEffect, Suspense } from "react"
import Link from "next/link"
import Image from "next/image"
import { useSearchParams } from "next/navigation"
import {
  Search,
  Truck,
  Package,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  MessageCircle,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  AlertCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ExchangePortalModal } from "@/components/store/ExchangePortalModal"

const TIMELINE_STEPS = [
  { key: "PENDING", label: "Order Received", sub: "Payment verified & entered system" },
  { key: "CONFIRMED", label: "Quality Inspection", sub: "Garment inspected at Tejgaon Flagship Hub" },
  { key: "PACKED", label: "Luxury Box Packaging", sub: "Wax sealed with satin ribbon" },
  { key: "SHIPPED", label: "Courier Dispatch", sub: "In transit with Pathao / Steadfast Express" },
  { key: "DELIVERED", label: "Delivered", sub: "Successfully received by patron" }
]

function OrderTrackingContent() {
  const searchParams = useSearchParams()
  const initialQuery = searchParams.get("query") || searchParams.get("order") || ""

  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [isLoading, setIsLoading] = useState(false)
  const [orders, setOrders] = useState<any[]>([])
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [waNumber, setWaNumber] = useState("8801602024452")
  useEffect(() => {
    fetch("/api/store/contact-info").then((r) => r.json()).then((d) => d?.whatsapp && setWaNumber(d.whatsapp)).catch(() => {})
  }, [])
  const [errorMessage, setErrorMessage] = useState("")
  const [exchangeModalOpen, setExchangeModalOpen] = useState(false)

  const performTrackingLookup = async (query: string) => {
    if (!query.trim()) return
    setIsLoading(true)
    setErrorMessage("")
    setOrders([])
    setSelectedOrder(null)

    try {
      const res = await fetch(`/api/track?query=${encodeURIComponent(query.trim())}`)
      const data = await res.json()

      if (res.ok && data.orders && data.orders.length > 0) {
        setOrders(data.orders)
        setSelectedOrder(data.orders[0])
      } else {
        setErrorMessage(data.error || "No shipment found matching your query.")
      }
    } catch (err) {
      setErrorMessage("Unable to connect to tracking server. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (initialQuery) {
      performTrackingLookup(initialQuery)
    }
  }, [initialQuery])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    performTrackingLookup(searchQuery)
  }

  // Calculate active step index based on order status
  const getActiveStepIndex = (status: string) => {
    switch (status) {
      case "PENDING": return 0
      case "CONFIRMED": return 1
      case "PACKED": return 2
      case "SHIPPED": return 3
      case "DELIVERED":
      case "PARTIALLY_DELIVERED": return 4
      default: return 1
    }
  }

  const activeIndex = selectedOrder ? getActiveStepIndex(selectedOrder.status) : 0

  const whatsappConciergeUrl = selectedOrder
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(
        `Hello Bindu Concierge, I would like live assistance for my Order #${selectedOrder.orderNumber} (Phone: ${selectedOrder.shippingPhone}).`
      )}`
    : `https://wa.me/${waNumber}?text=${encodeURIComponent(
        `Hello Bindu Concierge, I need assistance tracking my parcel.`
      )}`

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-bindu-navy pb-24">
      {/* Hero Search Banner */}
      <section className="bg-gradient-to-b from-[#071B3B] via-[#0A2540] to-[#071B3B] text-white pt-16 pb-20 px-4 md:px-8 border-b border-amber-400/20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#D4AF37_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

        <div className="container mx-auto max-w-3xl text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-amber-400/10 border border-amber-400/30 text-amber-300 text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] mb-6 rounded">
            <Truck className="w-3.5 h-3.5 text-amber-400" />
            Live Courier Dispatch & Post-Purchase Hub
          </div>

          <h1 className="font-serif text-3xl md:text-5xl font-light text-white mb-4">
            Track Your <span className="italic font-normal text-amber-300">Bespoke Delivery</span>
          </h1>

          <p className="text-xs md:text-sm text-slate-300 max-w-xl mx-auto mb-8 font-light leading-relaxed">
            Follow your order journey in real time from our Dhaka artisan hub to your doorstep with live Pathao & Steadfast integration.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="max-w-xl mx-auto flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter Order # (e.g. BIN-1001) or Phone (017...)"
                className="w-full bg-white/10 backdrop-blur-md border-white/20 text-white placeholder:text-slate-400 text-xs sm:text-sm py-6 pl-10 focus:border-amber-400 focus:bg-white/20 rounded"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
            <Button
              type="submit"
              disabled={isLoading}
              className="bg-amber-400 hover:bg-amber-500 text-bindu-navy text-xs font-bold uppercase tracking-widest py-6 px-8 rounded shadow-lg"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Locating...
                </span>
              ) : (
                "Track Parcel"
              )}
            </Button>
          </form>

          {/* Quick Examples */}
          <div className="mt-4 text-[10px] text-slate-400 font-mono">
            <span>Try sample lookup: </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("01700000000")
                performTrackingLookup("01700000000")
              }}
              className="text-amber-300 hover:underline mx-1"
            >
              01700000000
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("BIN-")
                performTrackingLookup("BIN-")
              }}
              className="text-amber-300 hover:underline mx-1"
            >
              Recent Orders
            </button>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="container mx-auto max-w-5xl px-4 md:px-8 py-10 md:py-14">
        
        {/* Error State */}
        {errorMessage && (
          <div className="max-w-2xl mx-auto p-5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-start gap-3 mb-8 shadow-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <strong className="block font-bold mb-0.5">Shipment Not Found</strong>
              <p>{errorMessage}</p>
              <p className="mt-2 text-slate-600">
                Need immediate help? Reach our WhatsApp Concierge at{" "}
                <a href={whatsappConciergeUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline text-emerald-700">
                  +880 1700-000000
                </a>.
              </p>
            </div>
          </div>
        )}

        {/* Multi-Order Tabs if queried by phone */}
        {orders.length > 1 && (
          <div className="mb-8">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-2">
              Found {orders.length} Shipments for this Phone Number:
            </span>
            <div className="flex flex-wrap gap-2">
              {orders.map((ord) => (
                <button
                  key={ord.id}
                  onClick={() => setSelectedOrder(ord)}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all border ${
                    selectedOrder?.id === ord.id
                      ? "bg-bindu-navy text-white border-bindu-navy shadow"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  Order #{ord.orderNumber} • ৳{ord.total.toLocaleString()} ({ord.status})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active Order Tracking Dashboard */}
        {selectedOrder && (
          <div className="space-y-8 animate-in fade-in duration-300">
            
            {/* Header Status Strip */}
            <div className="bg-white border border-bindu-border-grey p-6 rounded-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="font-serif text-2xl font-bold text-bindu-navy">
                    Order #{selectedOrder.orderNumber}
                  </h2>
                  <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 bg-amber-400/20 text-amber-900 border border-amber-400/30 rounded">
                    {selectedOrder.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Placed on {new Date(selectedOrder.createdAt).toLocaleDateString("en-BD", { day: "numeric", month: "long", year: "numeric" })} • Delivered via {selectedOrder.courier.name}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={selectedOrder.courier.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest rounded transition-colors shadow-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Live {selectedOrder.courier.name} Portal
                </a>
                <a
                  href={whatsappConciergeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-widest rounded transition-colors shadow-sm"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Concierge
                </a>
              </div>
            </div>

            {/* Interactive Animated Delivery Stepper */}
            <div className="bg-white border border-bindu-border-grey p-6 md:p-10 rounded-lg shadow-sm">
              <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-bindu-navy">
                  <Clock className="w-4 h-4 text-amber-500" />
                  Live Delivery Progression
                </div>
                <div className="text-xs font-mono text-slate-500">
                  Estimated Delivery: <strong className="text-bindu-navy">{selectedOrder.courier.estimatedDays}</strong>
                </div>
              </div>

              {/* Progress Line & Steps */}
              <div className="relative">
                {/* Horizontal Track Bar */}
                <div className="hidden md:block absolute top-5 left-8 right-8 h-1 bg-slate-100 z-0">
                  <div
                    className="h-full bg-gradient-to-r from-bindu-navy via-amber-400 to-emerald-500 transition-all duration-700"
                    style={{ width: `${(activeIndex / (TIMELINE_STEPS.length - 1)) * 100}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-6 relative z-10">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const isPassed = idx <= activeIndex
                    const isCurrent = idx === activeIndex

                    return (
                      <div key={step.key} className="flex md:flex-col items-center md:text-center gap-4 md:gap-2">
                        {/* Circle Badge */}
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 border-2 ${
                            isCurrent
                              ? "bg-amber-400 border-amber-500 text-bindu-navy shadow-lg scale-110 ring-4 ring-amber-100"
                              : isPassed
                              ? "bg-bindu-navy border-bindu-navy text-white"
                              : "bg-white border-slate-200 text-slate-400"
                          }`}
                        >
                          {isPassed ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            <span className="text-xs font-bold">{idx + 1}</span>
                          )}
                        </div>

                        {/* Text */}
                        <div>
                          <h4 className={`text-xs font-bold uppercase tracking-wider ${isCurrent ? "text-amber-800 font-extrabold" : isPassed ? "text-bindu-navy" : "text-slate-400"}`}>
                            {step.label}
                          </h4>
                          <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                            {step.sub}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Courier Consignment Info Box */}
              <div className="mt-10 p-4 bg-[#FAF9F6] border border-amber-300/60 rounded-lg grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold uppercase tracking-wider">Courier Service:</span>
                  <span className="font-bold text-bindu-navy">{selectedOrder.courier.name} Express</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold uppercase tracking-wider">Consignment ID:</span>
                  <span className="font-mono font-bold text-amber-900">{selectedOrder.courier.consignmentId}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold uppercase tracking-wider">Delivery Destination:</span>
                  <span className="font-bold text-slate-700">{selectedOrder.shippingArea}, {selectedOrder.shippingDistrict}</span>
                </div>
              </div>
            </div>

            {/* Items & 7-Day Hassle-Free Exchange Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Left 2 Cols: Ordered Items */}
              <div className="lg:col-span-2 bg-white border border-bindu-border-grey p-6 rounded-lg shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-serif text-lg font-bold text-bindu-navy">
                    Items in this Parcel ({selectedOrder.items.length})
                  </h3>
                  {selectedOrder.isEligibleForExchange && (
                    <button
                      onClick={() => setExchangeModalOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 px-3 py-1.5 rounded border border-amber-200 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Request Size / Color Exchange
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {selectedOrder.items.map((item: any) => (
                    <div key={item.id} className="p-3 border border-slate-100 rounded-lg flex items-center gap-4 bg-slate-50/50">
                      <div className="relative w-14 h-16 bg-white rounded overflow-hidden shrink-0 border border-slate-200">
                        <Image src={item.image} alt={item.productName} fill className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-bindu-navy truncate">{item.productName}</h4>
                        <p className="text-[11px] text-slate-500">
                          Size: <span className="font-bold text-slate-700">{item.size}</span> • Color: {item.color} • Qty: {item.quantity}
                        </p>
                      </div>
                      <div className="text-right font-mono text-sm font-bold text-bindu-navy">
                        ৳{(item.price * item.quantity).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 7-Day Guarantee Banner */}
                <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-lg flex items-start gap-3 mt-4">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-900">
                    <strong className="block font-bold">Bindu {selectedOrder.exchangeWindowDays ?? 7}-Day Hassle-Free Size Guarantee</strong>
                    <p className="mt-0.5 text-emerald-800 leading-relaxed">
                      If the fit isn&apos;t absolute perfection, exchange for a different size or color with 0-taka reverse pickup right from your doorstep.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Col: Recipient & Delivery Details */}
              <div className="bg-white border border-bindu-border-grey p-6 rounded-lg shadow-sm space-y-4">
                <h3 className="font-serif text-lg font-bold text-bindu-navy border-b border-slate-100 pb-3">
                  Recipient Information
                </h3>

                <div className="space-y-3 text-xs">
                  <div className="flex items-start gap-2.5 text-slate-700">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block text-bindu-navy">{selectedOrder.shippingName}</strong>
                      <p>{selectedOrder.shippingAddress}</p>
                      <p>{selectedOrder.shippingArea}, {selectedOrder.shippingDistrict}</p>
                      <p className="text-slate-500">{selectedOrder.shippingDivision} Division</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 text-slate-700 pt-2 border-t border-slate-100">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{selectedOrder.shippingPhone}</span>
                  </div>
                </div>

                {/* Reschedule Assistance CTA */}
                <div className="pt-4 border-t border-slate-100">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                    Need Delivery Time Rescheduling?
                  </span>
                  <a
                    href={whatsappConciergeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-widest rounded transition-colors shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Message Rider Concierge
                  </a>
                </div>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* 7-Day Exchange Modal */}
      {selectedOrder && (
        <ExchangePortalModal
          orderId={selectedOrder.id}
          orderNumber={selectedOrder.orderNumber}
          items={selectedOrder.items}
          windowDays={selectedOrder.exchangeWindowDays ?? 7}
          isOpen={exchangeModalOpen}
          onClose={() => setExchangeModalOpen(false)}
        />
      )}
    </div>
  )
}

export default function OrderTrackingPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center text-xs uppercase tracking-widest text-slate-400">Loading Order Tracking...</div>}>
      <OrderTrackingContent />
    </Suspense>
  )
}
