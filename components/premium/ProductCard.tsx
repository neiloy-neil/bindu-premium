"use client"

import { useState, MouseEvent } from "react"
import { getPriceRange, formatPriceRange, hasPieceVariants } from "@/lib/priceRange"
import Link from "next/link"
import Image from "next/image"
import { Heart, ShoppingBag, Plus, X, Check } from "lucide-react"
import { useRouter } from "next/navigation"
import { useWishlistStore } from "@/store/useWishlistStore"
import { useCartStore } from "@/store/useCartStore"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export default function PremiumProductCard({
  product,
  flashSalePrice,
  flashSaleLabel,
}: {
  product: any
  flashSalePrice?: number
  flashSaleLabel?: string
}) {
  const router = useRouter()
  const { toggleItem, isWishlisted } = useWishlistStore()
  const { addItem, openCart } = useCartStore()
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)
  const [selectedSize, setSelectedSize] = useState<string>("")
  
  const images = product.images || []
  const thumbnail = images[0]?.url || "/placeholder.svg"
  const hoverImage = images[1]?.url || thumbnail
  
  const displayPrice = flashSalePrice ?? Number(product.price)
  const comparePrice = product.comparePrice ? Number(product.comparePrice) : null
  const hasSale = !!comparePrice || !!flashSalePrice

  const isNew = product.isNew || false
  const isBestseller = product.isBestseller || false

  const variants = product.variants || []
  const priceRange = hasSale ? null : getPriceRange(product, variants)
  const isPieceProduct = hasPieceVariants(variants)
  const totalStock = variants.length > 0
    ? variants.reduce((sum: number, v: any) => sum + (v.stock || 0), 0)
    : null
  const isOutOfStock = totalStock === 0

  const wishlisted = isWishlisted(product.id)

  const handleWishlist = (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleItem({
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: Number(product.price),
      comparePrice,
      image: thumbnail,
      category: product.category?.name
    })
    if (!wishlisted) {
      toast.success("Added to Wishlist")
    } else {
      toast.info("Removed from Wishlist")
    }
  }

  const sizes = Array.from(new Set(variants.map((v: any) => v.size).filter(Boolean) || [])) as string[]

  const handleQuickAdd = (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isOutOfStock || isPieceProduct) {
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

  const handleSelectAndAdd = (size: string) => {
    const variant = variants.find((v: any) => v.size === size && (v.stock === undefined || v.stock > 0))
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
      size,
      color: variant?.color || "Default",
      quantity: 1,
    })
    setIsQuickAddOpen(false)
    toast.success(`${product.name} (${size}) added to bag`)
    openCart()
    setSelectedSize("")
  }

  return (
    <div className="group flex flex-col relative h-full">
      {/* Image Container */}
      <div className="relative aspect-[3/4] overflow-hidden bg-bindu-light-grey mb-3.5 rounded-xl border border-bindu-border-grey/60">
        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1">
          {isOutOfStock ? (
            <span className="bg-bindu-text-muted text-white text-[9px] md:text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider rounded">
              Sold Out
            </span>
          ) : hasSale ? (
            <span className="bg-bindu-red text-white text-[9px] md:text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider rounded shadow-sm">
              Sale
            </span>
          ) : isNew ? (
            <span className="bg-bindu-navy text-white text-[9px] md:text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider rounded shadow-sm">
              New
            </span>
          ) : isBestseller ? (
            <span className="bg-bindu-text-dark text-white text-[9px] md:text-[10px] font-bold px-2 py-0.5 uppercase tracking-wider rounded shadow-sm">
              Bestseller
            </span>
          ) : null}
        </div>

        <Link href={`/shop/${product.slug}`} className="relative block w-full h-full">
          <Image
            src={thumbnail}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, 33vw"
            className="object-cover transition-opacity duration-500 ease-in-out group-hover:opacity-0"
          />
          <Image
            src={hoverImage}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, 33vw"
            className="object-cover absolute inset-0 opacity-0 transition-opacity duration-500 ease-in-out group-hover:opacity-100"
          />
        </Link>

        {/* Mobile Quick Add Button */}
        {!isOutOfStock && (
          <button
            onClick={handleQuickAdd}
            className="md:hidden absolute bottom-2.5 right-2.5 z-10 w-9 h-9 rounded-full bg-white/95 text-bindu-navy shadow-md flex items-center justify-center border border-bindu-border-grey active:scale-95 transition-transform"
            aria-label="Quick add to bag"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        )}

        {/* Mobile Wishlist icon */}
        <button
          onClick={handleWishlist}
          className={`md:hidden absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/90 backdrop-blur flex items-center justify-center transition-colors shadow-sm ${
            wishlisted ? "text-bindu-red" : "text-bindu-text-muted hover:text-bindu-red"
          }`}
          aria-label="Save to wishlist"
        >
          <Heart className={`w-4 h-4 ${wishlisted ? "fill-current text-bindu-red" : ""}`} />
        </button>

        {/* Desktop Hover Actions */}
        <div className="absolute bottom-3 left-0 right-0 px-3 opacity-0 translate-y-3 transition-all duration-300 ease-out group-hover:opacity-100 group-hover:translate-y-0 hidden md:flex gap-2">
          {!isOutOfStock ? (
            <button
              onClick={handleQuickAdd}
              className="flex-1 bg-white/95 backdrop-blur text-bindu-navy font-bold text-xs uppercase tracking-wider py-2.5 hover:bg-bindu-navy hover:text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm rounded-lg"
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Quick Add
            </button>
          ) : (
            <Link
              href={`/shop/${product.slug}`}
              className="flex-1 bg-white/95 backdrop-blur text-bindu-text-muted font-bold text-xs uppercase tracking-wider py-2.5 text-center shadow-sm rounded-lg hover:text-bindu-navy"
            >
              View Details
            </Link>
          )}
          <button
            onClick={handleWishlist}
            className={`w-10 bg-white/95 backdrop-blur flex items-center justify-center transition-colors shadow-sm rounded-lg ${
              wishlisted
                ? "text-bindu-red"
                : "text-bindu-navy hover:bg-bindu-red hover:text-white"
            }`}
            title="Wishlist"
          >
            <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} />
          </button>
        </div>
      </div>

      {/* Info Container */}
      <div className="flex flex-col flex-1 px-1">
        <div className="flex justify-between items-start mb-1">
          <Link
            href={`/shop/${product.slug}`}
            className="font-heading font-medium text-bindu-navy text-sm md:text-base leading-tight hover:text-bindu-orange transition-colors line-clamp-1"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center gap-2 mt-0.5 mb-1.5">
          <span className="font-mono font-bold text-bindu-navy text-sm">
            {priceRange ? formatPriceRange(priceRange) : `৳${displayPrice.toLocaleString()}`}
          </span>
          {hasSale && comparePrice && (
            <span className="font-mono text-xs text-bindu-text-muted line-through">
              ৳{comparePrice.toLocaleString()}
            </span>
          )}
        </div>

        {/* Color Swatches */}
        {variants.length > 0 && (
          <div className="flex items-center gap-1.5 mt-auto pt-1">
            {Array.from(
              new Set(variants.map((v: any) => v.colorHex).filter(Boolean))
            ).map((hex: any, idx) => (
              <div
                key={idx}
                className="w-3 h-3 rounded-full border border-bindu-border-grey"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Instant Quick Add Size Picker Bottom Sheet / Modal */}
      <Dialog open={isQuickAddOpen} onOpenChange={setIsQuickAddOpen}>
        <DialogContent className="max-w-sm max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:max-h-[80vh] max-md:rounded-t-3xl max-md:border-t bg-bindu-white border-bindu-border-grey p-6 shadow-2xl">
          {/* Pull indicator for mobile */}
          <div className="md:hidden -mt-2 mb-3 flex justify-center">
            <div className="w-10 h-1 rounded-full bg-bindu-border-grey" />
          </div>

          <DialogHeader>
            <DialogTitle className="font-heading font-bold text-lg text-bindu-navy">
              Select Your Size
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-2">
            <div className="flex items-center gap-3 bg-bindu-light-grey p-3 rounded-xl border border-bindu-border-grey">
              <div className="w-14 h-16 relative bg-white rounded overflow-hidden shrink-0 border border-bindu-border-grey">
                <Image src={thumbnail} alt={product.name} fill sizes="56px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-heading font-bold text-sm text-bindu-navy truncate">
                  {product.name}
                </h4>
                <p className="font-mono text-bindu-orange font-bold text-sm mt-0.5">
                  ৳{displayPrice.toLocaleString()}
                </p>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-bindu-text-muted">
                  Available Sizes
                </span>
                <Link
                  href="/size-guide"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="text-xs text-bindu-orange hover:underline"
                >
                  Size Guide
                </Link>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {sizes.map((s) => {
                  const variant = variants.find((v: any) => v.size === s)
                  const hasStock = variant ? (variant.stock === undefined || variant.stock > 0) : true
                  return (
                    <button
                      key={s}
                      disabled={!hasStock}
                      onClick={() => handleSelectAndAdd(s)}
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

            <p className="text-[11px] text-bindu-text-muted text-center pt-1">
              Tap any size to add to your bag immediately.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
