"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import {
  Search, X, Loader2, TrendingUp, History, Sparkles,
  ArrowRight, Compass, Layers, ShoppingBag
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"

interface SearchProduct {
  id: string
  name: string
  slug: string
  price: number
  comparePrice?: number | null
  images: { url: string }[]
  category?: { name: string; slug: string } | null
  sizes?: string[]
}

interface SearchCategory {
  id: string
  name: string
  slug: string
}

const DEFAULT_TRENDING = [
  "Minimalist Jacquard Panjabi",
  "280 GSM Heavyweight Tee",
  "Mercerized Pique Polo",
  "Tailored Cotton Pajama",
  "Tapered Stretch Chino",
  "The Eid Edit",
]

const CAPSULE_LINKS = [
  { title: "The Heritage Arc", subtitle: "Festive Jacquard Panjabis", href: "/lookbook#heritage", image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?q=80&w=400&auto=format&fit=crop" },
  { title: "Everyday Luxury", subtitle: "Mercerized Polos & Tees", href: "/lookbook#everyday", image: "https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?q=80&w=400&auto=format&fit=crop" },
  { title: "Urban Drops", subtitle: "Boxy Heavyweight Streetwear", href: "/lookbook#urban", image: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?q=80&w=400&auto=format&fit=crop" },
]

export default function SearchModal({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("")
  const [products, setProducts] = useState<SearchProduct[]>([])
  const [matchingCategories, setMatchingCategories] = useState<SearchCategory[]>([])
  const [trendingKeywords, setTrendingKeywords] = useState<string[]>(DEFAULT_TRENDING)
  const [recentSearches, setRecentSearches] = useState<string[]>([])
  const [totalMatches, setTotalMatches] = useState(0)
  const [loading, setLoading] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  // Focus & Load Recents
  useEffect(() => {
    inputRef.current?.focus()
    try {
      const saved = localStorage.getItem("bindu_recent_searches")
      if (saved) setRecentSearches(JSON.parse(saved))
    } catch {
      // ignore
    }
  }, [])

  // Close on Escape or Global Shortcut Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  const saveRecentSearch = (term: string) => {
    const trimmed = term.trim()
    if (!trimmed) return
    const updated = [trimmed, ...recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6)
    setRecentSearches(updated)
    try {
      localStorage.setItem("bindu_recent_searches", JSON.stringify(updated))
    } catch {
      // ignore
    }
  }

  const handleClearRecents = () => {
    setRecentSearches([])
    try {
      localStorage.removeItem("bindu_recent_searches")
    } catch {
      // ignore
    }
  }

  const performSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setProducts([])
      setMatchingCategories([])
      setTotalMatches(0)
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      const data = await res.json()
      setProducts(data.products || [])
      setMatchingCategories(data.categories || [])
      setTotalMatches(data.total || 0)
      if (data.trending) setTrendingKeywords(data.trending)
    } catch {
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Debounced execution
  useEffect(() => {
    const timer = setTimeout(() => performSearch(query), 250)
    return () => clearTimeout(timer)
  }, [query, performSearch])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      saveRecentSearch(query)
      onClose()
      router.push(`/shop?search=${encodeURIComponent(query.trim())}`)
    }
  }

  const handleSelectKeyword = (keyword: string) => {
    setQuery(keyword)
    saveRecentSearch(keyword)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-bindu-navy/60 backdrop-blur-md p-4 sm:p-6 md:p-10 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-bindu-white border border-bindu-border-grey rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 mt-2 sm:mt-8 flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Search Command Bar */}
        <div className="p-4 sm:p-5 border-b border-bindu-border-grey bg-bindu-white sticky top-0 z-10">
          <form onSubmit={handleSubmit} className="flex items-center gap-3">
            <Search className="w-5 h-5 text-bindu-orange shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Panjabi, Supima tees, mercerized polos, fabric specs..."
              className="flex-1 bg-transparent text-sm sm:text-base font-medium text-bindu-navy outline-none placeholder:text-bindu-text-muted"
            />
            {loading && <Loader2 className="w-4 h-4 animate-spin text-bindu-orange shrink-0" />}
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-xs font-bold text-bindu-text-muted hover:text-bindu-navy uppercase tracking-wider px-2 py-1"
              >
                Clear
              </button>
            )}
            <div className="hidden sm:flex items-center gap-1 text-[10px] font-mono font-bold text-bindu-text-muted bg-bindu-light-grey border border-bindu-border-grey px-2 py-1 rounded">
              <span>ESC</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-bindu-light-grey text-bindu-navy transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </form>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          
          {/* ── STATE 1: EMPTY QUERY (Trending, Recents & Capsule Looks) ── */}
          {query.length < 2 && (
            <div className="space-y-6">
              
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-bindu-text-muted" /> Recent Searches
                    </p>
                    <button
                      type="button"
                      onClick={handleClearRecents}
                      className="text-[10px] uppercase font-bold text-bindu-text-muted hover:text-bindu-orange transition-colors"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => handleSelectKeyword(term)}
                        className="text-xs bg-bindu-light-grey hover:bg-bindu-orange/10 hover:text-bindu-orange hover:border-bindu-orange border border-bindu-border-grey px-3 py-1.5 rounded-full font-medium text-bindu-navy transition-all"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Trending Searches */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy mb-3 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-bindu-orange" /> Trending Searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {trendingKeywords.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => handleSelectKeyword(term)}
                      className="text-xs bg-bindu-light-grey hover:bg-bindu-navy hover:text-bindu-white border border-bindu-border-grey px-3 py-1.5 rounded-full font-medium text-bindu-navy transition-all flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3 h-3 text-bindu-orange" />
                      {term}
                    </button>
                  ))}
                </div>
              </div>

              {/* Curated Capsule Collections */}
              <div className="pt-2 border-t border-bindu-border-grey">
                <p className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy mb-3 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-bindu-orange" /> Curated Capsule Lookbooks
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {CAPSULE_LINKS.map((capsule) => (
                    <Link
                      key={capsule.title}
                      href={capsule.href}
                      onClick={onClose}
                      className="group flex items-center gap-3 p-2.5 rounded-xl border border-bindu-border-grey bg-bindu-light-grey/50 hover:bg-bindu-white hover:border-bindu-orange hover:shadow-xs transition-all"
                    >
                      <div className="relative w-12 h-14 rounded-lg overflow-hidden shrink-0">
                        <Image src={capsule.image} alt={capsule.title} fill sizes="48px" className="object-cover group-hover:scale-105 transition-transform" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-bindu-navy truncate group-hover:text-bindu-orange transition-colors">{capsule.title}</p>
                        <p className="text-[10px] text-bindu-text-muted truncate">{capsule.subtitle}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* ── STATE 2: ACTIVE QUERY RESULTS (Split Layout) ── */}
          {query.length >= 2 && (
            <div className="space-y-6">
              
              {/* Category Quick Filters */}
              {matchingCategories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-bindu-border-grey">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-text-muted">Categories:</span>
                  {matchingCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/category/${cat.slug}`}
                      onClick={onClose}
                      className="text-xs bg-bindu-orange/10 text-bindu-orange border border-bindu-orange/30 px-3 py-1 rounded-full font-bold uppercase tracking-wider hover:bg-bindu-orange hover:text-white transition-all flex items-center gap-1"
                    >
                      {cat.name} <ArrowRight className="w-3 h-3" />
                    </Link>
                  ))}
                </div>
              )}

              {/* Products Visual Grid */}
              {products.length > 0 ? (
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <p className="text-xs font-bold uppercase tracking-widest text-bindu-navy">
                      Matching Products ({totalMatches})
                    </p>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      className="text-xs text-bindu-orange font-bold uppercase tracking-wider hover:underline flex items-center gap-1"
                    >
                      View all results <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                    {products.map((p) => (
                      <Link
                        key={p.id}
                        href={`/shop/${p.slug}`}
                        onClick={() => {
                          saveRecentSearch(p.name)
                          onClose()
                        }}
                        className="group flex flex-col bg-bindu-light-grey/40 border border-bindu-border-grey hover:border-bindu-navy/60 rounded-xl overflow-hidden transition-all duration-300 hover:shadow-xs"
                      >
                        <div className="relative aspect-[3/4] w-full bg-bindu-light-grey overflow-hidden">
                          <Image
                            src={p.images?.[0]?.url || "/placeholder.svg"}
                            alt={p.name}
                            fill
                            sizes="(max-width: 640px) 50vw, 25vw"
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          {p.category && (
                            <span className="absolute top-2 left-2 bg-bindu-navy/80 backdrop-blur-xs text-white text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded">
                              {p.category.name}
                            </span>
                          )}
                        </div>

                        <div className="p-3 flex-1 flex flex-col justify-between">
                          <div>
                            <h4 className="font-heading font-bold text-xs text-bindu-navy line-clamp-1 group-hover:text-bindu-orange transition-colors">
                              {p.name}
                            </h4>
                            <div className="flex items-baseline gap-1.5 mt-1">
                              <span className="font-mono text-xs font-bold text-bindu-navy">
                                ৳{p.price.toLocaleString()}
                              </span>
                              {p.comparePrice && p.comparePrice > p.price && (
                                <span className="font-mono text-[10px] text-bindu-text-muted line-through">
                                  ৳{p.comparePrice.toLocaleString()}
                                </span>
                              )}
                            </div>
                          </div>

                          {p.sizes && p.sizes.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-bindu-border-grey/60 text-[9px] text-bindu-text-muted font-mono">
                              {p.sizes.slice(0, 4).map((sz) => (
                                <span key={sz} className="px-1 py-0.5 bg-white rounded border border-bindu-border-grey/60">
                                  {sz}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                !loading && (
                  <div className="py-12 text-center space-y-3">
                    <p className="text-sm font-bold text-bindu-navy">No products matching &quot;{query}&quot;</p>
                    <p className="text-xs text-bindu-text-muted max-w-sm mx-auto">
                      Try searching with broader terms like &quot;Panjabi&quot;, &quot;Polo&quot;, or &quot;Cotton&quot;.
                    </p>
                  </div>
                )
              )}

            </div>
          )}

        </div>

        {/* Bottom Bar CTA */}
        {query.length >= 2 && totalMatches > 0 && (
          <div className="p-3 bg-bindu-light-grey border-t border-bindu-border-grey flex items-center justify-between text-xs px-5">
            <span className="text-bindu-text-muted">
              Press <strong className="text-bindu-navy font-mono">Enter</strong> to explore full catalog
            </span>
            <button
              type="button"
              onClick={handleSubmit}
              className="text-bindu-navy font-bold uppercase tracking-widest text-[10px] hover:text-bindu-orange transition-colors flex items-center gap-1"
            >
              View all results <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
