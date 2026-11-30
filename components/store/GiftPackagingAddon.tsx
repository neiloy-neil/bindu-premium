"use client"

import React, { useState } from "react"
import { Gift, ChevronDown, ChevronUp } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useCartStore } from "@/store/useCartStore"

const QUICK_BOXES = [
  { id: "royal-navy", name: "Royal Navy & Gold Foil Box", price: 250 },
  { id: "midnight-wax", name: "Signature Matte & Wax Seal", price: 350 },
  { id: "leatherette-case", name: "Executive Leatherette Keepsake Case", price: 600 }
]

export function GiftPackagingAddon() {
  const { items, addItem, removeItem } = useCartStore()
  const [isOpen, setIsOpen] = useState(false)
  const [selectedBox, setSelectedBox] = useState(QUICK_BOXES[0])
  const [recipient, setRecipient] = useState("")
  const [message, setMessage] = useState("")

  // Check if cart already has packaging
  const existingPackaging = items.find((item) => item.variantId?.startsWith("packaging-") || item.id?.startsWith("packaging-"))

  const handleToggleAddPackaging = () => {
    if (existingPackaging) {
      removeItem(existingPackaging.variantId || existingPackaging.id)
    } else {
      addItem({
        id: `packaging-${selectedBox.id}`,
        variantId: `packaging-${selectedBox.id}`,
        productId: `packaging-${selectedBox.id}`,
        productSlug: "gifting",
        name: `[Gift Box] ${selectedBox.name}`,
        price: selectedBox.price,
        quantity: 1,
        image: "/Bindu-premium-logo-in-White-BG.png",
        color: "Signature Navy",
        size: "Standard Keepsake",
      })
    }
  }

  return (
    <div className="bg-[#FAF9F6] border border-amber-400/40 p-3.5 my-3 rounded-lg shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-amber-400/10 border border-amber-400/40 flex items-center justify-center text-amber-700 shrink-0">
            <Gift className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-bindu-navy">
                Luxury Gift Packaging
              </span>
              <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 bg-amber-400/20 text-amber-900 border border-amber-400/30">
                +৳{selectedBox.price}
              </span>
            </div>
            <p className="text-[10px] text-slate-500">
              Gold foil magnetic box, ribbon & handwritten note
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleAddPackaging}
            className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest transition-all rounded ${
              existingPackaging
                ? "bg-emerald-600 text-white"
                : "bg-bindu-navy text-white hover:bg-bindu-orange"
            }`}
          >
            {existingPackaging ? "Box Added ✓" : "Add Box"}
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="text-slate-400 hover:text-bindu-navy p-1"
          >
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="mt-3 pt-3 border-t border-amber-200/60 space-y-3">
          <div>
            <label className="text-[9px] font-bold uppercase tracking-wider text-bindu-navy block mb-1.5">
              Choose Box Presentation
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {QUICK_BOXES.map((box) => (
                <button
                  key={box.id}
                  type="button"
                  onClick={() => setSelectedBox(box)}
                  className={`p-1.5 text-left border rounded text-[10px] transition-all ${
                    selectedBox.id === box.id
                      ? "border-amber-500 bg-amber-50 font-bold"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <span className="block truncate">{box.name.split(" ")[0]} {box.name.split(" ")[1]}</span>
                  <span className="text-amber-800 font-semibold block">৳{box.price}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Input
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Recipient Name"
              className="text-[10px] h-7 bg-white"
            />
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Gift message / note"
              className="text-[10px] h-7 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  )
}
