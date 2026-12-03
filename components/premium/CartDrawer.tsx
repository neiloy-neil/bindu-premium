"use client"

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { ShoppingBag, Minus, Plus, Trash2, Tag, ChevronRight, Zap, X, ArrowRight, Sparkles } from "lucide-react"
import { useCartStore } from "@/store/useCartStore"
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed"
import Link from "next/link"
import Image from "next/image"
import { useState, useEffect } from "react"
import { toast } from "sonner"
import { Button } from "./Button"
import { GiftPackagingAddon } from "@/components/store/GiftPackagingAddon"

type CartBump = {
  id: string
  headline: string
  discountPct: number
  product: {
    id: string
    name: string
    slug: string
    price: number
    images: { url: string }[]
    variants: { id: string; size: string; color: string; stock: number }[]
  }
}

export default function PremiumCartDrawer({
  itemCount: propItemCount,
  freeShippingThreshold = null,
}: {
  itemCount?: number
  freeShippingThreshold?: number | null
}) {
  const {
    items,
    removeItem,
    updateQuantity,
    addItem,
    isOpen,
    closeCart,
    openCart,
    appliedCoupon: storeCoupon,
    setAppliedCoupon,
  } = useCartStore()
  const { items: recentlyViewed } = useRecentlyViewed()
  const recentItems = recentlyViewed.filter((p) => !items.some((ci) => ci.productId === p.id))

  const [bump, setBump] = useState<CartBump | null>(null)
  const [bumpAdded, setBumpAdded] = useState(false)
  const [couponCode, setCouponCode] = useState(storeCoupon?.couponCode ?? "")
  const [couponLoading, setCouponLoading] = useState(false)
  const [showCouponInput, setShowCouponInput] = useState(false)

  useEffect(() => {
    if (!isOpen || bump) return
    fetch("/api/store/order-bumps")
      .then((r) => r.json())
      .then((d) => {
        if (d.bumps?.length) setBump(d.bumps[0])
      })
      .catch(() => {})
  }, [isOpen, bump])

  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0)
  const itemCount = propItemCount ?? items.reduce((acc, item) => acc + item.quantity, 0)
  const couponDiscount = storeCoupon?.discount ?? 0
  const finalTotal = Math.max(0, subtotal - couponDiscount)

  const progressPct = freeShippingThreshold
    ? Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100))
    : 100
  const remainingForFreeShipping = freeShippingThreshold
    ? Math.max(0, freeShippingThreshold - subtotal)
    : 0

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault()
    if (!couponCode.trim()) return
    setCouponLoading(true)
    try {
      const res = await fetch("/api/store/apply-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode.trim(),
          items: items.map((i) => ({
            variantId: i.variantId,
            productId: i.productId,
            price: i.price,
            quantity: i.quantity,
          })),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Invalid coupon code")
      } else {
        setAppliedCoupon(data)
        toast.success(`Coupon applied! You save ৳${(data.discount || 0).toLocaleString()}`)
      }
    } catch {
      toast.error("Failed to apply coupon")
    } finally {
      setCouponLoading(false)
    }
  }

  function handleAddBump() {
    const v = bump?.product.variants?.find((x: any) => x.stock > 0)
    if (!bump || !v) return
    const discountedPrice = Math.round(bump.product.price * (1 - bump.discountPct / 100))
    addItem({
      id: v.id,
      variantId: v.id,
      productId: bump.product.id,
      productSlug: bump.product.slug,
      name: bump.product.name,
      price: discountedPrice,
      size: v.size || "Free",
      color: v.color || "Default",
      image: bump.product.images?.[0]?.url || "/placeholder.svg",
      quantity: 1,
    })
    setBumpAdded(true)
    toast.success("Exclusive offer added to bag!")
  }

  return (
    <Sheet open={isOpen} onOpenChange={(open) => (open ? openCart() : closeCart())}>
      <SheetTrigger className="relative text-bindu-navy hover:text-bindu-orange transition-colors flex items-center gap-2">
        <ShoppingBag className="w-5 h-5" />
        <span className="text-sm font-medium hidden md:inline-block">Bag</span>
        {itemCount > 0 && (
          <span className="absolute -top-1.5 -right-2 bg-bindu-orange text-bindu-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-in zoom-in-50 duration-200">
            {itemCount}
          </span>
        )}
      </SheetTrigger>

      <SheetContent className="flex flex-col w-full sm:max-w-md p-0 border-l border-bindu-border-grey bg-bindu-white max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:max-h-[88vh] max-md:rounded-t-3xl max-md:border-t max-md:border-l-0 shadow-2xl">
        {/* Mobile Pull/Drag Indicator */}
        <div className="md:hidden pt-3 pb-1 flex justify-center">
          <div className="w-12 h-1.5 rounded-full bg-bindu-border-grey/80" />
        </div>

        {/* Header */}
        <SheetHeader className="px-6 py-4 border-b border-bindu-border-grey flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <SheetTitle className="font-heading font-bold text-xl md:text-2xl text-bindu-navy">
              Shopping Bag
            </SheetTitle>
            <span className="text-xs bg-bindu-light-grey text-bindu-navy font-bold px-2 py-0.5 rounded-full border border-bindu-border-grey">
              {itemCount}
            </span>
          </div>
          <button
            onClick={() => closeCart()}
            className="p-1.5 text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </SheetHeader>

        {/* Free Shipping Progress Meter */}
        {freeShippingThreshold != null && freeShippingThreshold > 0 && items.length > 0 && (
          <div className="bg-bindu-light-grey px-6 py-3 border-b border-bindu-border-grey transition-all">
            <p className="text-xs text-bindu-navy font-medium mb-1.5 text-center flex items-center justify-center gap-1.5">
              {subtotal >= freeShippingThreshold ? (
                <span className="text-green-600 font-bold flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 fill-current" /> Free delivery unlocked!
                </span>
              ) : (
                <span>
                  Add <strong className="text-bindu-orange">৳{remainingForFreeShipping.toLocaleString()}</strong> more for <strong>Free Delivery</strong>
                </span>
              )}
            </p>
            <div className="w-full h-1.5 bg-bindu-border-grey rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 rounded-full ${
                  progressPct >= 100 ? "bg-green-500" : "bg-bindu-orange"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Item Feed */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-bindu-light-grey flex items-center justify-center text-bindu-text-muted border border-bindu-border-grey">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="font-heading font-bold text-xl text-bindu-navy">Your bag is empty</p>
                <p className="text-xs text-bindu-text-muted max-w-[240px] mx-auto">
                  Explore our premium collections and discover pieces crafted for confidence.
                </p>
              </div>
              <Link href="/shop" onClick={() => closeCart()} className="w-full max-w-xs">
                <Button variant="default" className="w-full">
                  Explore Collections
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.variantId}
                  className="flex gap-4 p-3 rounded-xl bg-bindu-white border border-bindu-border-grey hover:border-bindu-navy/40 transition-colors group"
                >
                  <Link
                    href={`/shop/${item.productSlug}`}
                    onClick={() => closeCart()}
                    className="relative h-[95px] w-[75px] shrink-0 bg-bindu-light-grey rounded-lg overflow-hidden border border-bindu-border-grey"
                  >
                    <Image
                      src={item.image || "/placeholder.svg"}
                      alt={item.name}
                      fill
                      sizes="75px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex-1 flex flex-col justify-between py-0.5">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <Link
                          href={`/shop/${item.productSlug}`}
                          onClick={() => closeCart()}
                          className="font-heading font-bold text-sm text-bindu-navy line-clamp-1 hover:text-bindu-orange transition-colors"
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeItem(item.variantId)}
                          className="text-bindu-text-muted hover:text-bindu-red transition-colors p-1"
                          title="Remove item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-[11px] text-bindu-text-muted mt-0.5 font-medium">
                        Size: <span className="font-bold text-bindu-navy">{item.size}</span>
                        {item.color && item.color !== "Default" && (
                          <> · Color: <span className="font-bold text-bindu-navy">{item.color}</span></>
                        )}
                      </p>
                    </div>

                    <div className="flex justify-between items-end mt-2">
                      <div className="flex items-center border border-bindu-border-grey rounded-lg bg-bindu-light-grey overflow-hidden">
                        <button
                          className="px-2.5 py-1 text-bindu-navy hover:bg-bindu-border-grey/50 transition-colors"
                          onClick={() => updateQuantity(item.variantId, Math.max(1, item.quantity - 1))}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-mono font-bold text-bindu-navy">
                          {item.quantity}
                        </span>
                        <button
                          className="px-2.5 py-1 text-bindu-navy hover:bg-bindu-border-grey/50 transition-colors"
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="font-mono font-bold text-sm text-bindu-navy">
                        ৳{(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Luxury Gift Packaging Addon */}
              <GiftPackagingAddon />

              {/* Order Bump Exclusive Offer */}
              {bump && !bumpAdded && (
                <div className="p-3.5 bg-bindu-light-grey/80 border border-dashed border-bindu-orange/60 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-bindu-orange bg-bindu-orange/10 px-2 py-0.5 rounded">
                      Special Offer
                    </span>
                    <span className="text-[11px] font-bold text-bindu-red">
                      {bump.discountPct}% OFF
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="relative w-12 h-14 bg-white rounded overflow-hidden shrink-0 border border-bindu-border-grey">
                      <Image
                        src={bump.product.images?.[0]?.url || "/placeholder.svg"}
                        alt={bump.product.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-bindu-navy truncate">{bump.product.name}</p>
                      <p className="text-[11px] font-mono text-bindu-orange font-bold">
                        ৳{Math.round(bump.product.price * (1 - bump.discountPct / 100)).toLocaleString()}{" "}
                        <span className="text-bindu-text-muted line-through text-[10px]">
                          ৳{bump.product.price.toLocaleString()}
                        </span>
                      </p>
                    </div>
                    <button
                      onClick={handleAddBump}
                      className="px-3 py-1.5 bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold rounded-lg transition-colors shadow-sm shrink-0"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer / Summary */}
        {items.length > 0 && (
          <div className="border-t border-bindu-border-grey bg-bindu-white p-5 md:p-6 space-y-4 shadow-[0_-4px_25px_rgba(0,0,0,0.06)] z-10 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]">
            {/* Promo Code Accordion */}
            <div>
              {!showCouponInput && !storeCoupon ? (
                <button
                  onClick={() => setShowCouponInput(true)}
                  className="text-xs font-bold text-bindu-text-muted hover:text-bindu-navy flex items-center gap-1 transition-colors"
                >
                  <Tag className="w-3.5 h-3.5" /> Have a promo code?
                </button>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="PROMO CODE"
                    className="flex-1 px-3 py-2 text-xs font-mono font-bold uppercase border border-bindu-border-grey rounded-lg focus:outline-none focus:border-bindu-navy bg-bindu-light-grey"
                  />
                  <button
                    type="submit"
                    disabled={couponLoading || !couponCode.trim()}
                    className="px-4 py-2 bg-bindu-navy text-white text-xs font-bold rounded-lg hover:bg-bindu-orange transition-colors disabled:opacity-50"
                  >
                    {couponLoading ? "..." : "Apply"}
                  </button>
                </form>
              )}
            </div>

            {/* Price breakdown */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-bindu-text-muted">
                <span>Subtotal</span>
                <span className="font-mono font-medium text-bindu-navy">
                  ৳{subtotal.toLocaleString()}
                </span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-bindu-orange font-medium">
                  <span>Coupon ({storeCoupon?.couponCode})</span>
                  <span className="font-mono">-৳{couponDiscount.toLocaleString()}</span>
                </div>
              )}

              {/* VIP Reward Points Indicator */}
              <div className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-amber-50 border border-amber-200/60 text-amber-900 font-medium">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-bindu-orange" />
                  VIP Club Reward
                </span>
                <span className="font-mono font-bold text-bindu-navy">
                  +{Math.floor(finalTotal / 10)} pts
                </span>
              </div>

              <div className="flex justify-between font-heading font-bold text-base pt-2 border-t border-bindu-border-grey text-bindu-navy">
                <span>Estimated Total</span>
                <span className="font-mono text-bindu-orange">
                  ৳{finalTotal.toLocaleString()}
                </span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col gap-2 pt-1">
              <Link
                href="/checkout"
                onClick={() => closeCart()}
                className="w-full py-4 bg-bindu-orange hover:bg-bindu-navy text-white font-bold text-sm tracking-wider uppercase rounded-xl transition-all duration-300 flex items-center justify-center gap-2 shadow-md hover:shadow-lg active:scale-[0.99]"
              >
                Checkout Now <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/cart"
                onClick={() => closeCart()}
                className="w-full py-2.5 text-center text-xs font-bold uppercase tracking-wider text-bindu-text-muted hover:text-bindu-navy transition-colors"
              >
                View Full Cart
              </Link>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
