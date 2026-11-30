"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ShoppingBag, Sparkles, Check, ChevronRight, Eye } from "lucide-react"
import { useCartStore } from "@/store/useCartStore"
import { toast } from "sonner"

export interface HotspotItem {
  id: string
  name: string
  slug: string
  /** When null/undefined the item is shown in catalogue mode: it links to `href` instead of adding to the bag. */
  price?: number | null
  comparePrice?: number | null
  href?: string
  image: string
  category: string
  x: number // percentage (0-100)
  y: number // percentage (0-100)
  sizes: string[]
}

export interface StyledLook {
  id: string
  title: string
  subtitle: string
  capsule: string
  image: string
  description: string
  href?: string
  items: HotspotItem[]
}

export default function ShopTheLook({
  looks,
  initialLookIndex = 0,
  className = "",
}: {
  looks: StyledLook[]
  initialLookIndex?: number
  className?: string
}) {
  const [activeLookIndex, setActiveLookIndex] = useState(initialLookIndex)
  const [activePinId, setActivePinId] = useState<string | null>(null)
  const currentLook = looks[activeLookIndex] || looks[0]

  // Track selected size for each item in the current look
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    currentLook.items.forEach((item) => {
      initial[item.id] = item.sizes[0] || "M"
    })
    return initial
  })

  const { addItem, openCart } = useCartStore()

  const handleSizeChange = (itemId: string, size: string) => {
    setSelectedSizes((prev) => ({ ...prev, [itemId]: size }))
  }

  const hasPricing = currentLook.items.every((i) => typeof i.price === "number")
  const itemHref = (item: HotspotItem) => item.href ?? `/shop/${item.slug}`
  const lookHref = currentLook.href ?? itemHref(currentLook.items[0])

  // Calculate bundle pricing
  const totalOriginalPrice = currentLook.items.reduce((acc, i) => acc + (i.price ?? 0), 0)
  const bundleDiscountPct = 10
  const totalDiscountedPrice = Math.round(totalOriginalPrice * (1 - bundleDiscountPct / 100))
  const totalSavings = totalOriginalPrice - totalDiscountedPrice

  // Add individual pinned item to bag
  const handleAddSingleItem = (item: HotspotItem) => {
    if (typeof item.price !== "number") return
    const chosenSize = selectedSizes[item.id] || item.sizes[0] || "M"
    addItem({
      id: `${item.id}-${chosenSize}`,
      variantId: `${item.id}-${chosenSize}`,
      productId: item.id,
      productSlug: item.slug,
      name: item.name,
      price: item.price,
      image: item.image,
      size: chosenSize,
      color: "Standard",
      quantity: 1,
    })
    toast.success(`${item.name} (${chosenSize}) added to your bag`)
    openCart()
  }

  // Add full outfit bundle with 10% discount
  const handleAddCompleteLook = () => {
    if (!hasPricing) return
    currentLook.items.forEach((item) => {
      const chosenSize = selectedSizes[item.id] || item.sizes[0] || "M"
      const discountedItemPrice = Math.round((item.price as number) * (1 - bundleDiscountPct / 100))
      addItem({
        id: `${item.id}-${chosenSize}-bundle`,
        variantId: `${item.id}-${chosenSize}-bundle`,
        productId: item.id,
        productSlug: item.slug,
        name: `${item.name} [Bundle]`,
        price: discountedItemPrice,
        image: item.image,
        size: chosenSize,
        color: "Standard",
        quantity: 1,
      })
    })
    toast.success(`Complete "${currentLook.title}" look added with 10% Bundle Discount!`)
    openCart()
  }

  return (
    <div className={`w-full ${className}`}>
      {/* Look Switcher Pills if multiple looks provided */}
      {looks.length > 1 && (
        <div className="flex items-center justify-center gap-2 mb-8 overflow-x-auto pb-2">
          {looks.map((look, idx) => (
            <button
              key={look.id}
              onClick={() => {
                setActiveLookIndex(idx)
                setActivePinId(null)
                // Initialize default sizes for newly selected look
                const newSizes: Record<string, string> = {}
                look.items.forEach((i) => {
                  newSizes[i.id] = i.sizes[0] || "M"
                })
                setSelectedSizes(newSizes)
              }}
              className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                activeLookIndex === idx
                  ? "bg-bindu-navy text-white shadow-md scale-105"
                  : "bg-bindu-white text-bindu-text-muted hover:text-bindu-navy border border-bindu-border-grey"
              }`}
            >
              {look.title}
            </button>
          ))}
        </div>
      )}

      {/* Main Interactive Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start bg-bindu-white border border-bindu-border-grey rounded-3xl p-4 md:p-8 shadow-sm">
        {/* Left Column: Interactive Editorial Photo with Hotspot Radar Pins */}
        <div className="lg:col-span-7 relative aspect-[3/4] md:aspect-[4/5] rounded-2xl overflow-hidden bg-bindu-light-grey border border-bindu-border-grey/60 group">
          <Image
            src={currentLook.image}
            alt={currentLook.title}
            fill
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover object-top transition-transform duration-1000 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/40 via-transparent to-transparent opacity-60 pointer-events-none" />

          {/* Capsule Tag */}
          <div className="absolute top-4 left-4 z-20">
            <span className="bg-bindu-navy/90 backdrop-blur text-white text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full border border-white/20">
              {currentLook.capsule}
            </span>
          </div>

          {/* Hotspot Pins */}
          {currentLook.items.map((item, idx) => {
            const isPinActive = activePinId === item.id
            return (
              <div
                key={item.id}
                style={{ top: `${item.y}%`, left: `${item.x}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
              >
                {/* Pulsating Ping */}
                <button
                  onClick={() => setActivePinId(isPinActive ? null : item.id)}
                  className="relative group/pin flex items-center justify-center p-2 focus:outline-none"
                  aria-label={`View ${item.name}`}
                >
                  <span className="absolute inline-flex h-8 w-8 animate-ping rounded-full bg-bindu-orange opacity-75" />
                  <span
                    className={`relative inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold shadow-lg transition-all duration-300 border-2 ${
                      isPinActive
                        ? "bg-bindu-orange text-white border-white scale-125 ring-4 ring-bindu-orange/30"
                        : "bg-white text-bindu-navy border-bindu-navy hover:scale-110 hover:bg-bindu-orange hover:text-white"
                    }`}
                  >
                    {idx + 1}
                  </span>
                </button>

                {/* Floating Hotspot Tooltip */}
                {isPinActive && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-56 bg-bindu-white/95 backdrop-blur-md border border-bindu-border-grey rounded-2xl p-3 shadow-2xl z-30 animate-in zoom-in-95 duration-200 text-left">
                    <div className="flex gap-2.5">
                      <div className="relative w-12 h-14 bg-bindu-light-grey rounded-lg overflow-hidden shrink-0 border border-bindu-border-grey">
                        <Image src={item.image} alt={item.name} fill sizes="48px" className="object-cover object-top" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-bindu-navy line-clamp-1">
                          {item.name}
                        </p>
                        {typeof item.price === "number" ? (
                          <>
                            <p className="font-mono text-xs font-bold text-bindu-orange mt-0.5">
                              ৳{item.price.toLocaleString()}
                            </p>
                            <button
                              onClick={() => handleAddSingleItem(item)}
                              className="mt-1.5 w-full py-1 bg-bindu-navy hover:bg-bindu-orange text-white text-[10px] font-bold uppercase tracking-wider rounded-md transition-colors"
                            >
                              + Add Item
                            </button>
                          </>
                        ) : (
                          <Link
                            href={itemHref(item)}
                            className="mt-1.5 block w-full py-1 text-center bg-bindu-navy hover:bg-bindu-orange text-white text-[10px] font-bold uppercase tracking-wider rounded-md transition-colors"
                          >
                            Shop {item.category}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Right Column: Complete Look Breakdown & 1-Click Bundle Checkout */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full space-y-6">
          <div>
            {/* Header info */}
            <div className="border-b border-bindu-border-grey pb-5">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-widest text-bindu-orange">
                  Curated Outfit
                </span>
                <span className="text-bindu-border-grey">·</span>
                <span className="text-[11px] text-bindu-text-muted uppercase tracking-wider">
                  {currentLook.items.length} Styled Pieces
                </span>
              </div>
              <h3 className="font-heading font-bold text-2xl md:text-3xl text-bindu-navy">
                {currentLook.title}
              </h3>
              <p className="text-xs text-bindu-text-muted mt-2 leading-relaxed">
                {currentLook.description}
              </p>
            </div>

            {/* List of styled pieces */}
            <div className="divide-y divide-bindu-border-grey/80 my-4">
              {currentLook.items.map((item, idx) => {
                const isSelectedPin = activePinId === item.id
                return (
                  <div
                    key={item.id}
                    className={`py-4 flex gap-3.5 transition-colors rounded-xl px-2 ${
                      isSelectedPin ? "bg-bindu-light-grey/80" : ""
                    }`}
                  >
                    {/* Item Number & Image */}
                    <div className="relative w-16 h-20 bg-bindu-light-grey rounded-xl overflow-hidden shrink-0 border border-bindu-border-grey">
                      <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover object-top" />
                      <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-bindu-navy text-white text-[9px] font-bold flex items-center justify-center font-mono">
                        {idx + 1}
                      </span>
                    </div>

                    {/* Details & Size Chips */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={itemHref(item)}
                            className="font-heading font-bold text-xs md:text-sm text-bindu-navy hover:text-bindu-orange transition-colors truncate"
                          >
                            {item.name}
                          </Link>
                          {typeof item.price === "number" && (
                            <span className="font-mono font-bold text-xs text-bindu-navy shrink-0">
                              ৳{item.price.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-bindu-text-muted uppercase tracking-wider mt-0.5">
                          {item.category}
                        </p>
                      </div>

                      {typeof item.price !== "number" ? (
                        <Link
                          href={itemHref(item)}
                          className="mt-2 text-[11px] font-bold text-bindu-navy hover:text-bindu-orange transition-colors uppercase tracking-wider"
                        >
                          Shop {item.category} →
                        </Link>
                      ) : (
                      /* Size Picker for this item */
                      <div className="flex items-center justify-between gap-2 mt-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-bindu-text-muted uppercase">
                            Size:
                          </span>
                          <div className="flex gap-1">
                            {item.sizes.map((s) => (
                              <button
                                key={s}
                                onClick={() => handleSizeChange(item.id, s)}
                                className={`w-7 h-6 text-[10px] font-mono font-bold rounded border transition-all ${
                                  selectedSizes[item.id] === s
                                    ? "bg-bindu-navy text-white border-bindu-navy shadow-xs"
                                    : "bg-white text-bindu-navy border-bindu-border-grey hover:border-bindu-navy"
                                }`}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* 1-tap single add button */}
                        <button
                          onClick={() => handleAddSingleItem(item)}
                          className="text-[11px] font-bold text-bindu-navy hover:text-bindu-orange transition-colors flex items-center gap-1"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" /> +
                        </button>
                      </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Catalogue mode: no prices yet, send shoppers to the category */}
          {!hasPricing && (
            <div className="bg-bindu-light-grey/80 border border-bindu-border-grey rounded-2xl p-5 space-y-3">
              <p className="text-[11px] text-bindu-text-muted leading-relaxed">
                Part of the Winter Collection 26/27. Browse the full range to see sizes and availability.
              </p>
              <Link
                href={lookHref}
                className="w-full py-4 bg-bindu-orange hover:bg-bindu-navy text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Shop This Look</span>
              </Link>
            </div>
          )}

          {/* Bundle Summary & 1-Click CTA */}
          {hasPricing && (
          <div className="bg-bindu-light-grey/80 border border-bindu-border-grey rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-bindu-orange" />
                  <span className="text-xs font-bold text-bindu-navy uppercase tracking-wider">
                    Full Outfit Bundle
                  </span>
                </div>
                <p className="text-[11px] text-bindu-text-muted mt-0.5">
                  Save 10% when you buy this look together
                </p>
              </div>

              <div className="text-right">
                <div className="font-mono font-bold text-lg text-bindu-orange">
                  ৳{totalDiscountedPrice.toLocaleString()}
                </div>
                <div className="font-mono text-xs text-bindu-text-muted line-through">
                  ৳{totalOriginalPrice.toLocaleString()}
                </div>
              </div>
            </div>

            <button
              onClick={handleAddCompleteLook}
              className="w-full py-4 bg-bindu-orange hover:bg-bindu-navy text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-300 shadow-md hover:shadow-lg active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add Complete Look ({currentLook.items.length} Items)</span>
            </button>
          </div>
          )}
        </div>
      </div>
    </div>
  )
}
