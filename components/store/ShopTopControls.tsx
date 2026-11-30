"use client"

import { useRouter } from "next/navigation"
import { Grid3X3, Grid2X2, Square, List as ListIcon, ArrowUpDown } from "lucide-react"

type Props = {
  current: {
    sort: string
    view: string
    category: string
    brandId: string
    size: string
    color: string
    minPrice: string
    maxPrice: string
    sale: string
    search: string
    take: string
  }
}

export default function ShopTopControls({ current }: Props) {
  const router = useRouter()

  function buildUrl(overrides: Partial<typeof current>) {
    const merged = { ...current, ...overrides }
    const p = new URLSearchParams()
    if (merged.category) p.set("category", merged.category)
    if (merged.brandId) p.set("brandId", merged.brandId)
    if (merged.size) p.set("size", merged.size)
    if (merged.color) p.set("color", merged.color)
    if (merged.sort && merged.sort !== "newest") p.set("sort", merged.sort)
    if (merged.minPrice) p.set("minPrice", merged.minPrice)
    if (merged.maxPrice) p.set("maxPrice", merged.maxPrice)
    if (merged.sale) p.set("sale", merged.sale)
    if (merged.search) p.set("search", merged.search)
    if (merged.take && merged.take !== "12") p.set("take", merged.take)
    if (merged.view && merged.view !== "grid") p.set("view", merged.view)
    return `/shop?${p.toString()}`
  }

  const is1Col = current.view === "1col"
  const isList = current.view === "list"
  const is2Col = !is1Col && !isList

  return (
    <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
      {/* Sort Select */}
      <div className="relative flex-1 md:flex-initial">
        <select
          value={current.sort || "newest"}
          onChange={(e) => router.push(buildUrl({ sort: e.target.value }))}
          className="w-full md:w-auto appearance-none border border-bindu-border-grey bg-white text-bindu-navy font-bold text-xs pl-3.5 pr-8 py-2.5 rounded-xl focus:ring-1 focus:ring-bindu-navy focus:border-bindu-navy outline-none cursor-pointer uppercase tracking-wider shadow-xs"
        >
          <option value="newest">Newest Arrivals</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
        <ArrowUpDown className="w-3.5 h-3.5 text-bindu-text-muted absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* View Grid Switcher */}
      <div className="flex items-center gap-1 bg-bindu-white border border-bindu-border-grey p-1 rounded-xl shadow-xs">
        {/* Mobile: 1-col editorial view */}
        <button
          onClick={() => router.push(buildUrl({ view: "1col" }))}
          className={`md:hidden p-1.5 rounded-lg transition-colors ${
            is1Col ? "bg-bindu-navy text-white shadow-xs" : "text-bindu-text-muted hover:text-bindu-navy"
          }`}
          title="Single Column Large View"
          aria-label="Single column view"
        >
          <Square className="w-4 h-4" />
        </button>

        {/* Mobile & Desktop: 2-col / standard grid */}
        <button
          onClick={() => router.push(buildUrl({ view: "grid" }))}
          className={`p-1.5 rounded-lg transition-colors ${
            is2Col ? "bg-bindu-navy text-white shadow-xs" : "text-bindu-text-muted hover:text-bindu-navy"
          }`}
          title="2 Column Grid View"
          aria-label="2 column grid view"
        >
          <Grid2X2 className="w-4 h-4" />
        </button>

        {/* Desktop: 3-col / List view */}
        <button
          onClick={() => router.push(buildUrl({ view: "list" }))}
          className={`hidden md:flex p-1.5 rounded-lg transition-colors ${
            isList ? "bg-bindu-navy text-white shadow-xs" : "text-bindu-text-muted hover:text-bindu-navy"
          }`}
          title="List View"
          aria-label="List view"
        >
          <ListIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
