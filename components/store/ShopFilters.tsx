"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Filter, X, Check, SlidersHorizontal } from "lucide-react"

type Category = { id: string; name: string; slug: string }
type Brand = { id: string; name: string }

type Props = {
  categories: Category[]
  brands: Brand[]
  current: {
    category: string
    brandId: string
    size: string
    color: string
    sort: string
    minPrice: string
    maxPrice: string
    sale: string
    search?: string
  }
}

const SIZES = ["S", "M", "L", "XL", "XXL"]

const COLORS = [
  { name: "Black", hex: "#000000" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Navy", hex: "#071B3B" },
  { name: "Orange", hex: "#FF6A00" },
  { name: "Olive", hex: "#556B2F" },
  { name: "Grey", hex: "#6b7280" },
]

export default function ShopFilters({ categories, brands, current }: Props) {
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [minPrice, setMinPrice] = useState(current.minPrice || "")
  const [maxPrice, setMaxPrice] = useState(current.maxPrice || "")

  const activeFiltersCount = [
    current.category,
    current.brandId,
    current.size,
    current.color,
    current.minPrice,
    current.maxPrice,
    current.sale,
  ].filter(Boolean).length

  const hasActiveFilters = activeFiltersCount > 0

  function buildUrl(overrides: Record<string, string>) {
    const p = new URLSearchParams()
    const base = { ...current, ...overrides }
    if (base.category) p.set("category", base.category)
    if (base.brandId) p.set("brandId", base.brandId)
    if (base.size) p.set("size", base.size)
    if (base.color) p.set("color", base.color)
    if (base.sort && base.sort !== "newest") p.set("sort", base.sort)
    if (base.minPrice) p.set("minPrice", base.minPrice)
    if (base.maxPrice) p.set("maxPrice", base.maxPrice)
    if (base.sale) p.set("sale", base.sale)
    if (base.search) p.set("search", base.search)
    return `/shop?${p.toString()}`
  }

  function navigate(overrides: Record<string, string>) {
    router.push(buildUrl(overrides))
  }

  function handleApplyPrice() {
    navigate({ minPrice, maxPrice })
    setMobileOpen(false)
  }

  function clearAll() {
    setMinPrice("")
    setMaxPrice("")
    router.push("/shop")
    setMobileOpen(false)
  }

  const filterContent = (
    <div className="space-y-6">
      {/* Category */}
      <div className="space-y-3">
        <h4 className="font-bold text-xs uppercase tracking-widest text-bindu-navy">Category</h4>
        <div className="space-y-1.5 text-xs">
          <button
            onClick={() => navigate({ category: "", brandId: "" })}
            className={`flex items-center justify-between w-full py-1.5 px-2.5 rounded-lg text-left transition-colors ${
              !current.category
                ? "bg-bindu-navy text-white font-bold"
                : "text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey"
            }`}
          >
            <span>All Categories</span>
            {!current.category && <Check className="w-3.5 h-3.5" />}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => navigate({ category: current.category === cat.slug ? "" : cat.slug })}
              className={`flex items-center justify-between w-full py-1.5 px-2.5 rounded-lg text-left transition-colors ${
                current.category === cat.slug
                  ? "bg-bindu-navy text-white font-bold"
                  : "text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey"
              }`}
            >
              <span>{cat.name}</span>
              {current.category === cat.slug && <Check className="w-3.5 h-3.5" />}
            </button>
          ))}
        </div>
      </div>

      {/* Size Picker */}
      <div className="space-y-3">
        <h4 className="font-bold text-xs uppercase tracking-widest text-bindu-navy">Size</h4>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => {
            const isSelected = current.size === s
            return (
              <button
                key={s}
                onClick={() => navigate({ size: isSelected ? "" : s })}
                className={`min-w-[40px] h-9 px-2.5 text-xs font-mono font-bold rounded-lg border transition-all ${
                  isSelected
                    ? "bg-bindu-navy border-bindu-navy text-white shadow-xs"
                    : "bg-white border-bindu-border-grey text-bindu-navy hover:border-bindu-navy"
                }`}
              >
                {s}
              </button>
            )
          })}
        </div>
      </div>

      {/* Color Filter */}
      <div className="space-y-3">
        <h4 className="font-bold text-xs uppercase tracking-widest text-bindu-navy">Color</h4>
        <div className="flex flex-wrap gap-2.5">
          {COLORS.map((col) => {
            const isSelected = current.color.toLowerCase() === col.name.toLowerCase()
            return (
              <button
                key={col.name}
                onClick={() => navigate({ color: isSelected ? "" : col.name })}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                  isSelected
                    ? "border-bindu-navy bg-bindu-light-grey font-bold text-bindu-navy shadow-xs"
                    : "border-bindu-border-grey bg-white text-bindu-text-muted hover:border-bindu-navy"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-black/20"
                  style={{ backgroundColor: col.hex }}
                />
                <span>{col.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-3">
        <h4 className="font-bold text-xs uppercase tracking-widest text-bindu-navy">Price Range (৳)</h4>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-bindu-border-grey rounded-lg focus:outline-none focus:border-bindu-navy bg-white"
          />
          <span className="text-bindu-text-muted text-xs">—</span>
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-bindu-border-grey rounded-lg focus:outline-none focus:border-bindu-navy bg-white"
          />
        </div>
        <button
          onClick={handleApplyPrice}
          className="w-full py-2 bg-bindu-navy text-white text-xs font-bold rounded-lg hover:bg-bindu-orange transition-colors"
        >
          Apply Price
        </button>
      </div>

      {/* Special Offers */}
      <div className="space-y-2 pt-2 border-t border-bindu-border-grey">
        <button
          onClick={() => navigate({ sale: current.sale === "true" ? "" : "true" })}
          className={`flex items-center justify-between w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
            current.sale === "true"
              ? "bg-bindu-red text-white"
              : "bg-bindu-light-grey text-bindu-navy hover:bg-bindu-border-grey/50"
          }`}
        >
          <span>🔥 Sale Items Only</span>
          {current.sale === "true" && <Check className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile Sticky Floating Filter Trigger Pill */}
      <div className="lg:hidden fixed bottom-20 left-1/2 -translate-x-1/2 z-30">
        <button
          onClick={() => setMobileOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-bindu-navy text-white font-bold text-xs uppercase tracking-wider rounded-full shadow-xl hover:bg-bindu-orange active:scale-95 transition-all border border-white/20"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filters</span>
          {activeFiltersCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-bindu-orange text-white text-[10px] font-bold flex items-center justify-center font-mono">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Mobile Filter Bottom Sheet */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />

          {/* Bottom Sheet Modal */}
          <div className="relative bg-bindu-white w-full max-h-[85vh] rounded-t-3xl border-t border-bindu-border-grey shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300">
            {/* Pull Handle */}
            <div className="pt-3 pb-1 flex justify-center">
              <div className="w-12 h-1.5 rounded-full bg-bindu-border-grey" />
            </div>

            {/* Header */}
            <div className="px-6 py-3 border-b border-bindu-border-grey flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-heading font-bold text-lg text-bindu-navy">Filters</h3>
                {activeFiltersCount > 0 && (
                  <span className="text-xs bg-bindu-orange/10 text-bindu-orange font-bold px-2 py-0.5 rounded-full">
                    {activeFiltersCount} active
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {hasActiveFilters && (
                  <button
                    onClick={clearAll}
                    className="text-xs text-bindu-red font-bold hover:underline"
                  >
                    Clear All
                  </button>
                )}
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 text-bindu-text-muted hover:text-bindu-navy rounded-full"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {filterContent}
            </div>

            {/* Sticky Bottom Actions */}
            <div className="p-4 bg-bindu-white border-t border-bindu-border-grey pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]">
              <button
                onClick={() => setMobileOpen(false)}
                className="w-full py-3.5 bg-bindu-navy hover:bg-bindu-orange text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-colors shadow-md"
              >
                View Results
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <div className="hidden lg:block w-64 shrink-0">
        <div className="bg-bindu-white border border-bindu-border-grey rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-bindu-border-grey">
            <h3 className="font-heading font-bold text-sm uppercase tracking-wider text-bindu-navy">
              Filters
            </h3>
            {hasActiveFilters && (
              <button
                onClick={clearAll}
                className="text-xs text-bindu-text-muted hover:text-bindu-red transition-colors flex items-center gap-1 font-medium"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>
          {filterContent}
        </div>
      </div>
    </>
  )
}
