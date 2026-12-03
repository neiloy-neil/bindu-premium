"use client"

import React, { useEffect, useState } from "react"
import Image from "next/image"
import {
  RotateCcw,
  CheckCircle2,
  Package,
  Truck,
  ShieldCheck,
  AlertCircle,
  X,
  RefreshCw,
  MessageCircle,
  Copy,
  Check
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

const EXCHANGE_REASONS = [
  { id: "size_small", label: "Size is too small / snug (Need larger size)" },
  { id: "size_large", label: "Size is too large / loose (Need smaller size)" },
  { id: "color_pref", label: "Prefer a different color / shade" },
  { id: "sleeve_length", label: "Collar or sleeve length alteration needed" },
  { id: "other", label: "Other / Style preference" }
]

const AVAILABLE_SIZES = ["S", "M", "L", "XL", "XXL", "38", "40", "42", "44", "46"]

interface ExchangeItem {
  id: string
  productName: string
  size: string
  color: string
  quantity: number
  price: number
  image: string
}

export function ExchangePortalModal({
  orderId,
  orderNumber,
  items,
  isOpen,
  onClose,
  windowDays = 7,
}: {
  windowDays?: number
  orderId: string
  orderNumber: string
  items: ExchangeItem[]
  isOpen: boolean
  onClose: () => void
}) {
  const [waNumber, setWaNumber] = useState("8801602024452")
  useEffect(() => {
    fetch("/api/store/contact-info").then((r) => r.json()).then((d) => d?.whatsapp && setWaNumber(d.whatsapp)).catch(() => {})
  }, [])
  const [selectedItemId, setSelectedItemId] = useState<string>(items[0]?.id || "")
  const [reason, setReason] = useState<string>(EXCHANGE_REASONS[0].id)
  const [desiredSize, setDesiredSize] = useState<string>("L")
  const [notes, setNotes] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [ticketResult, setTicketResult] = useState<any>(null)
  const [errorMsg, setErrorMsg] = useState("")
  const [copiedTicket, setCopiedTicket] = useState(false)

  if (!isOpen) return null

  const selectedItem = items.find((i) => i.id === selectedItemId) || items[0]

  const handleSubmitExchange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedItem) return
    setIsSubmitting(true)
    setErrorMsg("")

    try {
      const res = await fetch(`/api/orders/${orderId}/exchange`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: selectedItem.id,
          currentSize: selectedItem.size,
          desiredSize,
          reason,
          notes,
        })
      })

      const data = await res.json()
      if (res.ok && data.ticket) {
        setTicketResult(data.ticket)
      } else {
        setErrorMsg(data.error || "Failed to submit exchange request")
      }
    } catch (err) {
      setErrorMsg("Network error. Please try again or message our concierge.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedTicket(true)
    setTimeout(() => setCopiedTicket(false), 2000)
  }

  const whatsappMessage = encodeURIComponent(
    `Hello Bindu Concierge, I would like to inquire about my Exchange Ticket ${ticketResult?.exchangeTicketNumber || orderNumber} for Order #${orderNumber}.`
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#FAF9F6] w-full max-w-2xl border border-bindu-border-grey shadow-2xl rounded-lg overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-bindu-navy text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <RotateCcw className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold uppercase tracking-widest">{windowDays}-Day Size & Color Exchange</h3>
              <p className="text-[10px] text-slate-300">Order #{orderNumber} • Hassle-Free Doorstep Reverse Pickup</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-300 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {!ticketResult ? (
            <form onSubmit={handleSubmitExchange} className="space-y-6">
              
              {/* Step 1: Pick Item */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block mb-2">
                  1. Select Garment to Exchange
                </label>
                <div className="space-y-2">
                  {items.map((item) => {
                    const isSelected = item.id === selectedItemId
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedItemId(item.id)}
                        className={`p-3 border rounded flex items-center gap-3.5 cursor-pointer transition-all ${
                          isSelected
                            ? "border-amber-500 bg-amber-50/50 ring-1 ring-amber-500 shadow-sm"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="relative w-12 h-14 bg-slate-100 rounded overflow-hidden shrink-0 border border-slate-200">
                          <Image src={item.image} alt={item.productName} fill className="object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-bindu-navy truncate">{item.productName}</h4>
                          <p className="text-[11px] text-slate-500">
                            Current Size: <span className="font-bold text-slate-700">{item.size}</span> • Color: {item.color}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-mono font-bold text-bindu-navy">৳{item.price.toLocaleString()}</span>
                          <span className={`block text-[9px] font-bold uppercase mt-0.5 ${isSelected ? "text-amber-700" : "text-slate-400"}`}>
                            {isSelected ? "Selected ✓" : "Select"}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Step 2: Desired Replacement Size */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block mb-2">
                  2. Select Desired Replacement Size
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setDesiredSize(sz)}
                      className={`w-12 h-10 text-xs font-bold transition-all border rounded ${
                        desiredSize === sz
                          ? "bg-bindu-navy text-white border-bindu-navy shadow"
                          : "bg-white text-slate-700 border-slate-200 hover:border-bindu-navy/40"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 3: Reason */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block mb-2">
                  3. Reason for Exchange
                </label>
                <div className="space-y-1.5">
                  {EXCHANGE_REASONS.map((r) => (
                    <label
                      key={r.id}
                      className="flex items-center gap-2.5 p-2.5 bg-white border border-slate-200 rounded cursor-pointer hover:bg-slate-50 text-xs text-slate-700"
                    >
                      <input
                        type="radio"
                        name="reason"
                        value={r.id}
                        checked={reason === r.id}
                        onChange={() => setReason(r.id)}
                        className="accent-bindu-navy"
                      />
                      <span>{r.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Step 4: Notes */}
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block mb-1.5">
                  Additional Notes (Optional)
                </label>
                <Textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Provide any specific fit comments or delivery timing notes..."
                  className="text-xs resize-none bg-white"
                />
              </div>

              {/* VIP Complimentary Notice */}
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <p className="text-[11px] text-emerald-900 leading-snug">
                  <strong>Complimentary Service:</strong> Reverse doorstep pickup and delivery of replacement size are 100% free of charge under Bindu&apos;s {windowDays}-Day Guarantee.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded">
                  {errorMsg}
                </div>
              )}

              {/* Submit CTA */}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest py-6"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Generating Courier Pickup Ticket...
                  </span>
                ) : (
                  "Generate Instant Reverse Pickup Ticket"
                )}
              </Button>
            </form>
          ) : (
            // Success Confirmation View
            <div className="text-center space-y-6 py-4 animate-in fade-in duration-300">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded">
                  Exchange Request Confirmed
                </span>
                <h3 className="font-serif text-2xl font-bold text-bindu-navy mt-2">
                  Reverse Pickup Dispatched
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto mt-1">
                  Our dedicated courier partner will arrive at your address to collect the garment and hand over your replacement size.
                </p>
              </div>

              {/* Ticket Card */}
              <div className="bg-white border-2 border-dashed border-amber-500/60 p-5 rounded-lg text-left space-y-3 shadow-sm max-w-lg mx-auto">
                <div className="flex justify-between items-center border-b border-slate-100 pb-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Exchange Ticket #</span>
                  <div className="flex items-center gap-2 font-mono font-bold text-sm text-bindu-navy">
                    <span>{ticketResult.exchangeTicketNumber}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(ticketResult.exchangeTicketNumber)}
                      className="text-slate-400 hover:text-bindu-navy"
                    >
                      {copiedTicket ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Garment:</span>
                    <span className="font-bold text-slate-800 line-clamp-1">{ticketResult.productName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Size Exchange:</span>
                    <span className="font-bold text-bindu-navy">{ticketResult.currentSize} ➔ {ticketResult.replacementSize}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Courier Service:</span>
                    <span className="font-medium text-slate-700">{ticketResult.courier}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Pickup Charge:</span>
                    <span className="font-bold text-emerald-600">{ticketResult.pickupFee}</span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-600 bg-amber-50/50 p-2.5 rounded">
                  <strong>Instructions:</strong> {ticketResult.instructions}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md mx-auto pt-2">
                <a
                  href={`https://wa.me/${waNumber}?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1"
                >
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-widest py-5">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    WhatsApp Concierge
                  </Button>
                </a>
                <Button
                  variant="outline"
                  onClick={onClose}
                  className="text-xs font-bold uppercase tracking-widest py-5 border-slate-300"
                >
                  Done
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
