"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { getPriceRange, formatPriceRange, hasPieceVariants } from "@/lib/priceRange"
import Link from "next/link"
import Image from "next/image"
import { Star, Heart, ShoppingBag, Plus } from "lucide-react"
import { useCartStore } from "@/store/useCartStore"
import { useWishlistStore } from "@/store/useWishlistStore"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export default function ProductCard({
  product,
  flashSalePrice,
  flashSaleLabel,
  avgRating,
  reviewCount,
}: {
  product: any
  flashSalePrice?: number
  flashSaleLabel?: string
  avgRating?: number | null
  reviewCount?: number | null
}) {
  const router = useRouter()
  const images = product.images || []
  const thumbnail = images[0]?.url || "/placeholder.svg"
  
  const displayPrice = flashSalePrice ?? Number(product.price)
  const comparePrice = product.comparePrice ? Number(product.comparePrice) : null
  const hasSale = !!comparePrice || !!flashSalePrice

  const variants = product.variants || []
  const priceRange = hasSale ? null : getPriceRange(product, variants)
  const isPieceProduct = hasPieceVariants(variants)
  const sizes = Array.from(new Set(variants.map((v: any) => v.size).filter(Boolean) || ["S", "M", "L", "XL"])) as string[]
  
  const totalStock = variants.length > 0
    ? variants.reduce((sum: number, v: any) => sum + (v.stock || 0), 0)
    : null
  const isOutOfStock = totalStock === 0

  const { addItem, openCart } = useCartStore()
  const { toggleItem, isWishlisted } = useWishlistStore()
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)

  const wishlisted = isWishlisted(product.id)

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleItem({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      comparePrice,
      image: thumbnail,
      category: product.category?.name,
    })
    if (!wishlisted) {
      toast.success("Added to Wishlist")
    } else {
      toast.info("Removed from Wishlist")
    }
  }

  const handleQuickAddClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock) return
    if (isPieceProduct) {
      router.push(`/shop/${product.slug}`)
      return
    }
    if (sizes.length <= 1) {
      // a real, in-stock variant only; otherwise send the shopper to the product page
      const v = variants.find((x: any) => x.stock > 0)
      if (!v) {
        router.push(`/shop/${product.slug}`)
        return
      }
      const vId = v.id
      addItem({
        id: vId,
        variantId: vId,
        productId: product.id,
        productSlug: product.slug,
        name: product.name,
        price: displayPrice,
        image: thumbnail,
        quantity: 1,
        size: v?.size || "Free",
        color: v?.color || "Default",
      })
      toast.success(`${product.name} added to bag`)
      openCart()
    } else {
      setIsQuickAddOpen(true)
    }
  }

  const handleSelectSize = (s: string) => {
    const variant = variants.find((v: any) => v.size === s && (v.stock === undefined || v.stock > 0))
    if (!variant && variants.length > 0) {
      toast.error("This size is out of stock")
      return
    }
    const vId = variant ? variant.id : product.id
    addItem({
      id: vId,
      variantId: vId,
      productId: product.id,
      productSlug: product.slug,
      name: product.name,
      price: variant?.price ? Number(variant.price) : displayPrice,
      image: thumbnail,
      size: s,
      color: variant?.color || "Default",
      quantity: 1,
    })
    setIsQuickAddOpen(false)
    toast.success(`${product.name} (${s}) added to bag`)
    openCart()
  }
  
  return (
    <div className="bg-bindu-white border border-bindu-border-grey rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300 relative group flex flex-col h-full">
      {/* Badges */}
      {isOutOfStock ? (
        <div className="absolute top-3 left-3 bg-bindu-text-muted text-white text-xs font-black px-2.5 py-1 rounded-md z-10">
          SOLD OUT
        </div>
      ) : hasSale ? (
        <div className="absolute top-3 left-3 bg-bindu-red text-white text-xs font-black px-2.5 py-1 rounded-md z-10 shadow-xs">
          SALE
        </div>
      ) : null}

      <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
        <button
          onClick={handleWishlist}
          className={`w-7 h-7 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-xs transition-colors ${
            wishlisted ? "text-bindu-red" : "text-bindu-text-muted hover:text-bindu-red"
          }`}
          aria-label="Wishlist"
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? "fill-current" : ""}`} />
        </button>
        <span className="bg-bindu-navy/80 text-white text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider backdrop-blur">
          {product.category?.name || "POLO"}
        </span>
      </div>
      
      <div className="relative aspect-square overflow-hidden bg-bindu-light-grey">
        <Link href={`/shop/${product.slug}`}>
          <Image
            src={thumbnail}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Mobile Quick Add Button */}
        {!isOutOfStock && (
          <button
            onClick={handleQuickAddClick}
            className="md:hidden absolute bottom-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white text-bindu-navy shadow-md flex items-center justify-center border border-bindu-border-grey active:scale-90 transition-transform"
            aria-label="Quick add"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center gap-1 mb-2">
          <div className="flex text-bindu-orange">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`w-3.5 h-3.5 ${
                  n <= Math.round(avgRating || 5) ? "fill-current" : "text-bindu-border-grey"
                }`}
              />
            ))}
          </div>
          <span className="text-xs text-bindu-text-muted">({reviewCount || 0})</span>
        </div>
        
        <Link
          href={`/shop/${product.slug}`}
          className="font-heading font-bold text-bindu-navy text-sm md:text-base leading-tight mb-3 line-clamp-2 hover:text-bindu-orange transition-colors"
        >
          {product.name}
        </Link>
        
        <div className="mt-auto">
          <div className="flex items-center justify-between mb-4">
            <div className="flex flex-col">
              <span className="font-mono font-black text-xl text-bindu-navy">
                {priceRange ? formatPriceRange(priceRange) : `৳${displayPrice.toLocaleString()}`}
              </span>
              {hasSale && comparePrice && (
                <span className="font-mono text-xs text-bindu-text-muted line-through">
                  ৳{comparePrice.toLocaleString()}
                </span>
              )}
            </div>
          </div>
          
          <button 
            disabled={isOutOfStock}
            onClick={handleQuickAddClick}
            className={`w-full font-bold py-3 rounded-xl text-xs transition-colors uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs
              ${
                isOutOfStock
                  ? "bg-bindu-light-grey text-bindu-text-muted cursor-not-allowed border border-bindu-border-grey"
                  : "bg-bindu-navy text-white hover:bg-bindu-orange active:scale-[0.99]"
              }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {isOutOfStock ? "Sold Out" : "Quick Add"}
          </button>
        </div>
      </div>

      {/* Quick Add Modal */}
      <Dialog open={isQuickAddOpen} onOpenChange={setIsQuickAddOpen}>
        <DialogContent className="max-w-sm max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:rounded-t-3xl max-md:border-t bg-bindu-white border-bindu-border-grey p-6 shadow-2xl">
          <div className="md:hidden -mt-2 mb-3 flex justify-center">
            <div className="w-10 h-1 rounded-full bg-bindu-border-grey" />
          </div>
          <DialogHeader>
            <DialogTitle className="font-heading font-bold text-lg text-bindu-navy">
              Select Size
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="flex items-center gap-3 bg-bindu-light-grey p-3 rounded-xl border border-bindu-border-grey">
              <div className="w-12 h-14 relative bg-white rounded overflow-hidden shrink-0 border border-bindu-border-grey">
                <Image src={thumbnail} alt={product.name} fill className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-heading font-bold text-sm text-bindu-navy truncate">{product.name}</p>
                <p className="font-mono text-bindu-orange font-bold text-sm mt-0.5">{priceRange ? formatPriceRange(priceRange) : `৳${displayPrice.toLocaleString()}`}</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {sizes.map((s) => {
                const variant = variants.find((v: any) => v.size === s)
                const hasStock = variant ? (variant.stock === undefined || variant.stock > 0) : true
                return (
                  <button
                    key={s}
                    disabled={!hasStock}
                    onClick={() => handleSelectSize(s)}
                    className={`h-12 flex flex-col items-center justify-center font-mono text-sm rounded-xl border transition-all ${
                      hasStock
                        ? "border-bindu-border-grey bg-bindu-white text-bindu-navy hover:border-bindu-navy hover:bg-bindu-navy hover:text-white active:scale-95 shadow-xs"
                        : "border-bindu-border-grey/50 bg-bindu-light-grey text-bindu-text-muted/50 cursor-not-allowed line-through"
                    }`}
                  >
                    <span className="font-bold">{s}</span>
                    {hasStock && variant?.stock && variant.stock <= 3 && (
                      <span className="text-[9px] text-bindu-red font-sans">
                        {variant.stock} left
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
