"use client"

import { useState } from "react"
import Image from "next/image"
import { toast } from "sonner"
import { Plus, Check, Sparkles, ShoppingBag, ArrowRight } from "lucide-react"
import { useCartStore } from "@/store/useCartStore"
import { Button } from "@/components/ui/button"

interface ComplementaryItem {
  id: string
  name: string
  slug: string
  price: number
  image: string
  category: string
  sizes: string[]
}

interface CompleteTheLookPDPProps {
  currentProduct: {
    id: string
    name: string
    slug: string
    price: number
    image: string
    selectedVariantId?: string
    selectedSize?: string
  }
  pairedItems?: ComplementaryItem[]
}

export default function CompleteTheLookPDP({
  currentProduct,
  pairedItems = [],
}: CompleteTheLookPDPProps) {
  const { addItem, openCart } = useCartStore()

  // Default pairing items if none passed
  const isPanjabi = currentProduct.name.toLowerCase().includes("panjabi")
  const isPolo = currentProduct.name.toLowerCase().includes("polo")

  const defaultPairings: ComplementaryItem[] = isPanjabi
    ? [
        {
          id: "pair-trouser-01",
          name: "Tailored Crisp White Pajama",
          slug: "tailored-cotton-pajama",
          price: 1850,
          image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=600&auto=format&fit=crop",
          category: "Bottoms",
          sizes: ["38", "40", "42", "44"],
        },
      ]
    : isPolo
    ? [
        {
          id: "pair-chino-01",
          name: "Tapered Stretch Chino (Charcoal)",
          slug: "tapered-stretch-chino",
          price: 2850,
          image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=600&auto=format&fit=crop",
          category: "Bottoms",
          sizes: ["30", "32", "34", "36"],
        },
      ]
    : [
        {
          id: "pair-cargo-01",
          name: "Minimalist Utility Cargo (Olive)",
          slug: "minimalist-utility-cargo",
          price: 3200,
          image: "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?q=80&w=600&auto=format&fit=crop",
          category: "Bottoms",
          sizes: ["30", "32", "34", "36"],
        },
      ]

  const items = pairedItems.length > 0 ? pairedItems : defaultPairings
  const [selectedPairSizes, setSelectedPairSizes] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {}
    items.forEach((item) => {
      initial[item.id] = item.sizes[0] || "M"
    })
    return initial
  })

  const [isAdding, setIsAdding] = useState(false)

  // Pricing
  const companionTotal = items.reduce((s, i) => s + i.price, 0)
  const fullOutfitPrice = currentProduct.price + companionTotal
  const discountAmount = Math.round(fullOutfitPrice * 0.1)
  const bundlePrice = fullOutfitPrice - discountAmount

  const handleAddBundle = () => {
    setIsAdding(true)

    // Add main product
    addItem({
      id: currentProduct.selectedVariantId || currentProduct.id,
      variantId: currentProduct.selectedVariantId || currentProduct.id,
      productId: currentProduct.id,
      productSlug: currentProduct.slug,
      name: currentProduct.name,
      price: currentProduct.price,
      size: currentProduct.selectedSize || "Standard",
      color: "Standard",
      image: currentProduct.image,
      quantity: 1,
    })

    // Add paired items
    items.forEach((item) => {
      addItem({
        id: item.id,
        variantId: item.id,
        productId: item.id,
        productSlug: item.slug,
        name: item.name,
        price: item.price,
        size: selectedPairSizes[item.id] || "Standard",
        color: "Standard",
        image: item.image,
        quantity: 1,
      })
    })

    setIsAdding(false)
    toast.success("Complete Look added to Cart with 10% Bundle Discount!")
    openCart()
  }

  return (
    <div className="bg-bindu-white border border-bindu-border-grey rounded-2xl p-6 shadow-xs mt-8">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-bindu-border-grey">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-bindu-orange flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Coordinated Styling
          </span>
          <h3 className="font-heading font-bold text-lg text-bindu-navy uppercase tracking-tight mt-0.5">
            Complete The Look
          </h3>
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest bg-bindu-navy text-bindu-white px-2.5 py-1 rounded">
          10% Off Bundle
        </span>
      </div>

      {/* Outfit Combination Visual */}
      <div className="pt-4 space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* Main Product Mini Card */}
          <div className="flex items-center gap-3 w-full sm:flex-1 p-3 bg-bindu-light-grey rounded-xl border border-bindu-border-grey">
            <div className="relative w-14 h-16 bg-white rounded overflow-hidden shrink-0">
              <Image src={currentProduct.image || "/placeholder.svg"} alt={currentProduct.name} fill sizes="56px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[9px] font-bold uppercase text-bindu-orange">This Item</span>
              <p className="text-xs font-bold text-bindu-navy truncate">{currentProduct.name}</p>
              <p className="text-xs font-mono font-bold text-bindu-navy mt-0.5">৳{currentProduct.price.toLocaleString()}</p>
            </div>
          </div>

          <div className="text-bindu-text-muted font-bold text-lg hidden sm:block">+</div>

          {/* Paired Companion Item */}
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 w-full sm:flex-1 p-3 bg-bindu-light-grey rounded-xl border border-bindu-border-grey">
              <div className="relative w-14 h-16 bg-white rounded overflow-hidden shrink-0">
                <Image src={item.image || "/placeholder.svg"} alt={item.name} fill sizes="56px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[9px] font-bold uppercase text-neutral-500">Pair With</span>
                <p className="text-xs font-bold text-bindu-navy truncate">{item.name}</p>
                <div className="flex items-center justify-between mt-1 gap-2">
                  <p className="text-xs font-mono font-bold text-bindu-navy">৳{item.price.toLocaleString()}</p>
                  <select
                    value={selectedPairSizes[item.id] || item.sizes[0]}
                    onChange={(e) => setSelectedPairSizes({ ...selectedPairSizes, [item.id]: e.target.value })}
                    className="text-[10px] bg-white border border-bindu-border-grey rounded px-1.5 py-0.5 font-bold text-bindu-navy outline-none"
                  >
                    {item.sizes.map((sz) => (
                      <option key={sz} value={sz}>
                        Size {sz}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bundle Summary & Action Button */}
        <div className="p-4 bg-linear-to-r from-bindu-light-grey to-amber-500/5 rounded-xl border border-bindu-border-grey flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-[10px] uppercase font-bold text-bindu-text-muted block">Bundle Total</span>
            <div className="flex items-baseline gap-2">
              <span className="font-heading text-xl font-black text-bindu-navy font-mono">
                ৳{bundlePrice.toLocaleString()}
              </span>
              <span className="text-xs font-mono line-through text-bindu-text-muted">
                ৳{fullOutfitPrice.toLocaleString()}
              </span>
              <span className="text-[10px] font-bold text-bindu-orange uppercase">
                Save ৳{discountAmount.toLocaleString()}
              </span>
            </div>
          </div>

          <Button
            onClick={handleAddBundle}
            disabled={isAdding}
            className="w-full sm:w-auto bg-bindu-navy hover:bg-bindu-orange text-bindu-white text-xs uppercase font-bold tracking-widest px-6 py-5 gap-2 transition-colors shadow-md"
          >
            <ShoppingBag className="w-4 h-4" />
            Add Complete Look (10% Off)
          </Button>
        </div>
      </div>
    </div>
  )
}
