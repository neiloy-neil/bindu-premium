"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  Lock,
  Unlock,
  Sparkles,
  Clock,
  Crown,
  Flame,
  Zap,
  ShoppingBag,
  Bell,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  KeyRound,
  AlertCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCartStore } from "@/store/useCartStore"

// Exclusive VIP Early Vault Drop Items
const VIP_VAULT_PRODUCTS = [
  {
    id: "vault-panjabi-1",
    name: "Regal Jacquard Pure Silk Panjabi - Imperial Gold",
    price: 6950,
    originalPrice: 8500,
    discountPct: 18,
    image: "/products/panjabi-1.jpg",
    totalStock: 30,
    claimedStock: 26,
    stockLeft: 4,
    sizes: ["38", "40", "42", "44"],
    badge: "Exclusive 30-Piece Batch",
    slug: "shop"
  },
  {
    id: "vault-polo-1",
    name: "Limited Edition Supima 260 GSM Heavyweight Polo - Olive Bronze",
    price: 2850,
    originalPrice: 3500,
    discountPct: 19,
    image: "/products/polo-1.jpg",
    totalStock: 40,
    claimedStock: 33,
    stockLeft: 7,
    sizes: ["S", "M", "L", "XL"],
    badge: "VIP Early Allocation",
    slug: "shop"
  }
]

// Public Flash Sale Collection Items
const PUBLIC_FLASH_PRODUCTS = [
  {
    id: "flash-1",
    name: "Signature Supima Cotton Polo - Midnight Navy",
    price: 2100,
    originalPrice: 2800,
    discountPct: 25,
    image: "/products/polo-1.jpg",
    totalStock: 50,
    claimedStock: 41,
    stockLeft: 9,
    sizes: ["S", "M", "L", "XL", "XXL"],
    badge: "Flash Deal",
    slug: "shop"
  },
  {
    id: "flash-2",
    name: "Heritage Tailored Formal Shirt - Crisp Oxford White",
    price: 2950,
    originalPrice: 4200,
    discountPct: 30,
    image: "/products/shirt-1.jpg",
    totalStock: 35,
    claimedStock: 29,
    stockLeft: 6,
    sizes: ["38", "40", "42", "44"],
    badge: "Limited Stock",
    slug: "shop"
  },
  {
    id: "flash-3",
    name: "Artisan Embroidered Kurta - Charcoal Slate",
    price: 3850,
    originalPrice: 4950,
    discountPct: 22,
    image: "/products/kurta-1.jpg",
    totalStock: 25,
    claimedStock: 21,
    stockLeft: 4,
    sizes: ["40", "42", "44"],
    badge: "High Velocity",
    slug: "shop"
  }
]

export function CampaignsVaultClient() {
  const { addItem, openCart } = useCartStore()

  // Countdown Timer state
  const [timeLeft, setTimeLeft] = useState({ days: 1, hours: 14, minutes: 22, seconds: 45 })
  
  // Vault state
  const [isVaultUnlocked, setIsVaultUnlocked] = useState(false)
  const [passkeyInput, setPasskeyInput] = useState("")
  const [passkeyError, setPasskeyError] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)

  // SMS Reminder Form
  const [smsPhone, setSmsPhone] = useState("")
  const [smsSubscribed, setSmsSubscribed] = useState(false)

  // Size selections
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({})
  const [addedToast, setAddedToast] = useState<string | null>(null)

  // Ticking countdown effect
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 }
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 }
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 }
        if (prev.days > 0) return { ...prev, days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 }
        return prev
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Verify Vault Passkey
  const handleVerifyPasskey = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!passkeyInput.trim()) return
    setIsVerifying(true)
    setPasskeyError("")

    try {
      const res = await fetch("/api/campaigns/vault-unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passkey: passkeyInput })
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setIsVaultUnlocked(true)
      } else {
        setPasskeyError(data.error || "Invalid VIP passkey")
      }
    } catch (err) {
      setPasskeyError("Unable to verify. Please try again.")
    } finally {
      setIsVerifying(false)
    }
  }

  // Handle Quick Add to Cart
  const handleQuickAdd = (product: any) => {
    const chosenSize = selectedSizes[product.id] || product.sizes[0]
    addItem({
      id: `${product.id}-${chosenSize}`,
      variantId: `${product.id}-${chosenSize}`,
      productId: product.id,
      productSlug: product.slug,
      name: product.name,
      price: product.price,
      quantity: 1,
      image: product.image,
      size: chosenSize,
      color: "Signature"
    })
    setAddedToast(`${product.name} (${chosenSize}) added to bag!`)
    setTimeout(() => setAddedToast(null), 3500)
  }

  return (
    <div className="space-y-16">
      
      {/* Toast */}
      {addedToast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-bindu-navy text-white px-6 py-3 shadow-2xl border border-amber-400 flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-bold uppercase tracking-widest">{addedToast}</span>
          <button onClick={() => openCart()} className="text-xs uppercase font-bold text-amber-300 underline ml-2">
            View Bag
          </button>
        </div>
      )}

      {/* HERO FLASH SALE TICKER SECTION */}
      <section className="bg-gradient-to-b from-[#071B3B] via-[#0A2540] to-[#071B3B] text-white p-8 md:p-14 rounded-2xl border border-amber-400/30 relative overflow-hidden shadow-2xl">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#D4AF37_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1 bg-amber-400/20 text-amber-300 text-[10px] font-bold uppercase tracking-[0.25em] rounded-full border border-amber-400/30">
            <Flame className="w-4 h-4 text-amber-400 animate-pulse" />
            Mid-Season Grand Flash Drop
          </div>

          <h2 className="font-serif text-3xl md:text-5xl font-light text-white">
            Limited Reserve <span className="italic font-normal text-amber-300">Flash Vault</span>
          </h2>

          <p className="text-xs md:text-sm text-slate-300 max-w-xl mx-auto font-light leading-relaxed">
            Curated selection of our highest GSM Supima cottons and embroidered panjabis at up to 30% off. When Dhaka inventory reaches zero, prices return to standard retail.
          </p>

          {/* Live Countdown Timer Digits */}
          <div className="flex justify-center items-center gap-3 sm:gap-6 pt-4">
            {[
              { val: timeLeft.days, unit: "Days" },
              { val: timeLeft.hours, unit: "Hours" },
              { val: timeLeft.minutes, unit: "Mins" },
              { val: timeLeft.seconds, unit: "Secs" }
            ].map((d, i) => (
              <div key={i} className="flex flex-col items-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-black/50 backdrop-blur-md border border-amber-400/40 rounded-xl flex items-center justify-center font-mono font-extrabold text-2xl sm:text-3xl text-amber-300 shadow-inner">
                  {String(d.val).padStart(2, "0")}
                </div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mt-2 font-mono">
                  {d.unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 1: TIME-LOCKED VIP EARLY ACCESS VAULT */}
      <section className="bg-white border border-bindu-border-grey rounded-2xl overflow-hidden shadow-sm">
        
        {/* Vault Header Bar */}
        <div className="bg-gradient-to-r from-[#111827] via-[#071B3B] to-[#111827] text-white p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-amber-400/30">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${
              isVaultUnlocked ? "bg-amber-400 text-bindu-navy border-white" : "bg-white/10 text-amber-400 border-white/20"
            }`}>
              {isVaultUnlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-xl font-bold">
                  The Arc VIP Private Vault
                </h3>
                <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-amber-400 text-bindu-navy rounded font-mono">
                  {isVaultUnlocked ? "UNLOCKED" : "LOCKED"}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {isVaultUnlocked
                  ? "Exclusive early access active. Enjoy VIP priority allocation before the public drop."
                  : "Members-only 24-hour early access window. Public launch in 14 hours."}
              </p>
            </div>
          </div>

          {isVaultUnlocked && (
            <div className="flex items-center gap-2 bg-amber-400/20 text-amber-300 px-4 py-2 rounded-lg border border-amber-400/40 text-xs font-bold uppercase tracking-widest font-mono">
              <Crown className="w-4 h-4 text-amber-400" />
              VIP Gold Pass Active
            </div>
          )}
        </div>

        {/* Vault Body Content */}
        {!isVaultUnlocked ? (
          // LOCKED STATE: Passkey Verification & SMS Waitlist Alert
          <div className="p-8 md:p-14 text-center max-w-xl mx-auto space-y-6">
            <div className="w-16 h-16 rounded-full bg-amber-400/10 border border-amber-400/30 flex items-center justify-center mx-auto text-amber-600">
              <KeyRound className="w-8 h-8" />
            </div>

            <div>
              <h4 className="font-serif text-2xl font-bold text-bindu-navy">
                Enter Arc VIP Passkey
              </h4>
              <p className="text-xs text-bindu-text-muted mt-1 max-w-sm mx-auto">
                Enter your secret VIP passkey sent to your WhatsApp/SMS to unlock the vault immediately.
              </p>
            </div>

            {/* Passkey Form */}
            <form onSubmit={handleVerifyPasskey} className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={passkeyInput}
                  onChange={(e) => setPasskeyInput(e.target.value)}
                  placeholder="e.g. VIP-EID-2026"
                  className="text-xs font-mono uppercase tracking-widest text-center py-6"
                />
                <Button
                  type="submit"
                  disabled={isVerifying}
                  className="bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest px-6"
                >
                  {isVerifying ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Unlock Vault"}
                </Button>
              </div>

              {passkeyError && (
                <p className="text-xs text-rose-600 font-semibold">{passkeyError}</p>
              )}

              <p className="text-[10px] text-slate-400 font-mono">
                Hint: Try demo passkey <code className="text-amber-700 font-bold">VIP-EID-2026</code> or <code className="text-amber-700 font-bold">ARC-GOLD</code>
              </p>
            </form>

            {/* Public SMS Waitlist Reminder Form */}
            <div className="pt-6 border-t border-slate-100 space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Not an Arc VIP yet? Get notified 15 mins before public launch:
              </span>
              {!smsSubscribed ? (
                <div className="flex gap-2 max-w-md mx-auto">
                  <Input
                    type="tel"
                    value={smsPhone}
                    onChange={(e) => setSmsPhone(e.target.value)}
                    placeholder="Enter mobile (017...)"
                    className="text-xs"
                  />
                  <Button
                    type="button"
                    onClick={() => {
                      if (smsPhone.length >= 11) setSmsSubscribed(true)
                    }}
                    variant="outline"
                    className="text-xs font-bold uppercase tracking-wider text-bindu-navy border-bindu-navy"
                  >
                    <Bell className="w-3.5 h-3.5 mr-1" />
                    Alarm Me
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded font-semibold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  You will receive an SMS alert 15 mins before public drop!
                </div>
              )}
            </div>
          </div>
        ) : (
          // UNLOCKED STATE: Exclusive Vault Items
          <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600 bg-amber-50 px-3 py-1 rounded">
                  Private Drop Allocation
                </span>
                <h4 className="font-serif text-2xl font-bold text-bindu-navy mt-1">
                  Single-Batch Artisan Reserve
                </h4>
              </div>
              <button
                onClick={() => setIsVaultUnlocked(false)}
                className="text-xs text-slate-400 hover:text-bindu-navy font-mono"
              >
                Lock Vault
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {VIP_VAULT_PRODUCTS.map((prod) => {
                const chosenSize = selectedSizes[prod.id] || prod.sizes[0]
                const claimPercentage = Math.round((prod.claimedStock / prod.totalStock) * 100)

                return (
                  <div key={prod.id} className="border border-amber-300/80 bg-[#FAF9F6] rounded-xl p-6 shadow-sm flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      <div className="relative h-64 bg-slate-200 rounded-lg overflow-hidden">
                        <Image src={prod.image} alt={prod.name} fill className="object-cover" />
                        <div className="absolute top-3 left-3 bg-amber-400 text-bindu-navy text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded shadow">
                          {prod.badge}
                        </div>
                        <div className="absolute top-3 right-3 bg-rose-600 text-white text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded">
                          -{prod.discountPct}% OFF
                        </div>
                      </div>

                      <div>
                        <h5 className="font-serif text-lg font-bold text-bindu-navy">{prod.name}</h5>
                        <div className="flex items-baseline gap-3 mt-1">
                          <span className="font-serif text-xl font-bold text-bindu-navy">৳{prod.price.toLocaleString()}</span>
                          <span className="text-xs text-slate-400 line-through">৳{prod.originalPrice.toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Stock Velocity Bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px] font-semibold">
                          <span className="text-rose-700 flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5" />
                            Only {prod.stockLeft} pieces remaining in Dhaka Hub!
                          </span>
                          <span className="text-slate-500 font-mono">{claimPercentage}% Claimed</span>
                        </div>
                        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-amber-500 to-rose-600 transition-all duration-500"
                            style={{ width: `${claimPercentage}%` }}
                          />
                        </div>
                      </div>

                      {/* Size Selector */}
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block mb-1.5">
                          Select Size
                        </label>
                        <div className="flex gap-2">
                          {prod.sizes.map((sz) => (
                            <button
                              key={sz}
                              type="button"
                              onClick={() => setSelectedSizes({ ...selectedSizes, [prod.id]: sz })}
                              className={`w-10 h-9 text-xs font-bold rounded border transition-all ${
                                chosenSize === sz
                                  ? "bg-bindu-navy text-white border-bindu-navy shadow"
                                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              {sz}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <Button
                      onClick={() => handleQuickAdd(prod)}
                      className="w-full bg-amber-400 hover:bg-amber-500 text-bindu-navy text-xs font-bold uppercase tracking-widest py-6 shadow-md"
                    >
                      <ShoppingBag className="w-4 h-4 mr-2" />
                      Quick Add to Bag (Size {chosenSize})
                    </Button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

      </section>

      {/* SECTION 2: ACTIVE PUBLIC FLASH SALE COLLECTION */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-bindu-border-grey pb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded">
              Public Live Drops
            </span>
            <h3 className="font-serif text-2xl font-bold text-bindu-navy mt-1">
              Active Flash Sale Collection
            </h3>
          </div>
          <p className="text-xs text-slate-500 font-mono">
            Ticking live • Verified Dhaka warehouse dispatch
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {PUBLIC_FLASH_PRODUCTS.map((prod) => {
            const chosenSize = selectedSizes[prod.id] || prod.sizes[0]
            const claimPercentage = Math.round((prod.claimedStock / prod.totalStock) * 100)

            return (
              <div key={prod.id} className="bg-white border border-bindu-border-grey rounded-xl overflow-hidden shadow-sm flex flex-col justify-between group">
                <div>
                  <div className="relative h-64 bg-slate-100 overflow-hidden">
                    <Image
                      src={prod.image}
                      alt={prod.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute top-3 left-3 bg-rose-600 text-white text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded shadow">
                      -{prod.discountPct}% FLASH DEAL
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <h4 className="font-serif text-base font-bold text-bindu-navy line-clamp-1">{prod.name}</h4>
                    
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-serif text-xl font-bold text-bindu-navy">৳{prod.price.toLocaleString()}</span>
                      <span className="text-xs text-slate-400 line-through">৳{prod.originalPrice.toLocaleString()}</span>
                    </div>

                    {/* Velocity Bar */}
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[10px] font-semibold">
                        <span className="text-rose-700">Only {prod.stockLeft} left in stock!</span>
                        <span className="text-slate-400 font-mono">{claimPercentage}% claimed</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500"
                          style={{ width: `${claimPercentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Size Selector */}
                    <div className="pt-2">
                      <label className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        Size:
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {prod.sizes.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setSelectedSizes({ ...selectedSizes, [prod.id]: sz })}
                            className={`px-2.5 py-1 text-[11px] font-bold rounded border transition-all ${
                              chosenSize === sz
                                ? "bg-bindu-navy text-white border-bindu-navy"
                                : "bg-slate-50 text-slate-700 border-slate-200"
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <Button
                    onClick={() => handleQuickAdd(prod)}
                    className="w-full bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest py-5"
                  >
                    Quick Add to Bag ({chosenSize})
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* SECTION 3: UPCOMING CAMPAIGN TEASERS */}
      <section className="bg-slate-100 p-8 md:p-10 rounded-2xl border border-slate-200">
        <div className="text-center max-w-xl mx-auto mb-8">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Next on the Horizon
          </span>
          <h3 className="font-serif text-2xl font-bold text-bindu-navy mt-1">
            Upcoming Seasonal Drops
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            Get your wardrobe ready for the latest artisan fabric releases
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="text-[9px] font-mono uppercase tracking-widest text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                Dropping in 6 Days
              </span>
              <h4 className="font-serif text-lg font-bold text-bindu-navy">The Heritage Festive Silk Kurta Drop</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Hand-spun mulberry silk blends with antique zari neck embroidery tailored for wedding festivities.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-xs">
              <span className="text-slate-400 font-mono">150 Pieces Nationwide</span>
              <span className="text-amber-800 font-bold">Arc VIPs get 24h Early Access</span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col justify-between">
            <div className="space-y-2">
              <span className="text-[9px] font-mono uppercase tracking-widest text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                Dropping in 14 Days
              </span>
              <h4 className="font-serif text-lg font-bold text-bindu-navy">The High-Density Supima Summer Linen Capsule</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Ultra-breathable linen shirts woven specifically to withstand high humidity Dhaka climates.
              </p>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-xs">
              <span className="text-slate-400 font-mono">Limited Edition</span>
              <span className="text-blue-800 font-bold">Pre-Register on WhatsApp</span>
            </div>
          </div>
        </div>
      </section>

    </div>
  )
}
