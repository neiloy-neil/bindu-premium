"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Search, Menu, X, ChevronDown, User, Gift, MapPin } from "lucide-react"
import { useState, useEffect, useCallback, useRef } from "react"
import { useCartStore } from "@/store/useCartStore"
import PremiumCartDrawer from "@/components/premium/CartDrawer"
import SearchModal from "@/components/store/SearchModal"
import { WINTER_CATEGORIES } from "@/components/premium/winterData"
import { SHOP_COLUMNS, MOBILE_SECONDARY } from "@/components/premium/navData"
import { RETAIL_OUTLETS } from "@/lib/outlets"

type NavFlashSale = { name: string; discountType: string; discountValue: number; endsAt: string }
type MenuKey = "winter" | "shop"

function useCountdown(endsAt: string) {
  const [label, setLabel] = useState("")
  useEffect(() => {
    if (!endsAt) return
    const tick = () => {
      const diff = new Date(endsAt).getTime() - Date.now()
      if (diff <= 0) { setLabel(""); return }
      const h = Math.floor(diff / 3600000), m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000)
      const pad = (n: number) => String(n).padStart(2, "0")
      setLabel(`${pad(h)}:${pad(m)}:${pad(s)}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [endsAt])
  return label
}

const linkBase = "text-[11px] font-bold uppercase tracking-widest transition-colors whitespace-nowrap"

export default function PremiumHeader({
  freeShippingThreshold = null,
  storeTagline = "Style, Within. Premium Menswear.",
  activeFlashSale = null,
}: {
  freeShippingThreshold?: number | null
  storeName?: string
  storeTagline?: string
  categories?: { id: string; name: string; slug: string }[]
  activeFlashSale?: NavFlashSale | null
}) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mobileSection, setMobileSection] = useState<MenuKey | null>(null)
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const itemCount = useCartStore((s) => s.items.reduce((acc, i) => acc + i.quantity, 0))
  const flashCountdown = useCountdown(activeFlashSale?.endsAt || "")

  const openMenuNow = useCallback((key: MenuKey) => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setOpenMenu(key)
  }, [])
  const closeMenuSoon = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setOpenMenu(null), 120)
  }, [])

  useEffect(() => {
    setOpenMenu(null)
    setMobileOpen(false)
    setMobileSection(null)
  }, [pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null)
        setMobileOpen(false)
        return
      }
      const tag = (document.activeElement as HTMLElement | null)?.tagName
      if (tag === "INPUT" || tag === "TEXTAREA") return
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || e.key === "/") {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [mobileOpen])

  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`)
  const navLink = (href: string, highlight = false) =>
    `${linkBase} ${active(href) ? "text-bindu-orange" : highlight ? "text-bindu-navy hover:text-bindu-orange" : "text-bindu-navy/70 hover:text-bindu-navy"}`

  const menuTrigger = (key: MenuKey, href: string, label: string, dot = false) => (
    <div
      className="flex items-center h-full"
      onMouseEnter={() => openMenuNow(key)}
      onMouseLeave={closeMenuSoon}
      onFocus={() => openMenuNow(key)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) closeMenuSoon() }}
    >
      <Link
        href={href}
        aria-haspopup="true"
        aria-expanded={openMenu === key}
        className={`${linkBase} h-full inline-flex items-center gap-1.5 ${openMenu === key || active(href) ? "text-bindu-orange" : "text-bindu-navy hover:text-bindu-orange"}`}
      >
        {dot && <span className="w-1.5 h-1.5 rounded-full bg-bindu-orange" aria-hidden="true" />}
        {label}
        <ChevronDown className={`w-3 h-3 transition-transform ${openMenu === key ? "rotate-180" : ""}`} aria-hidden="true" />
      </Link>

      <div
        className={`absolute left-0 right-0 top-full bg-bindu-white border-b border-bindu-border-grey shadow-[0_20px_40px_rgba(7,27,59,0.08)] transition-all duration-200 ${openMenu === key ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-1"}`}
      >
        <div className="container mx-auto px-4 lg:px-8 py-8">
          {key === "winter" ? (
            <div className="grid grid-cols-[1fr_auto] gap-10 items-start">
              <div>
                <h4 className="text-[10px] font-bold text-bindu-navy uppercase tracking-widest mb-5 border-b border-bindu-border-grey pb-2">
                  Winter Collection 26/27
                </h4>
                <ul className="grid grid-cols-4 gap-x-8 gap-y-4">
                  {WINTER_CATEGORIES.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/category/${c.slug}`} className="flex items-center gap-3 group/item">
                        <span className="relative w-11 h-14 shrink-0 overflow-hidden bg-bindu-light-grey border border-bindu-border-grey">
                          <Image src={c.image} alt="" fill sizes="44px" style={{ objectPosition: c.position }} className="object-cover" />
                        </span>
                        <span className="text-xs font-semibold text-bindu-text-muted group-hover/item:text-bindu-orange transition-colors">{c.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/winter" className="self-center text-[10px] font-bold uppercase tracking-widest text-bindu-orange border-b border-bindu-orange pb-0.5 whitespace-nowrap">
                Shop All Winter →
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-8">
              {SHOP_COLUMNS.map((col) => (
                <div key={col.title}>
                  <h4 className="text-[10px] font-bold text-bindu-navy uppercase tracking-widest mb-4 border-b border-bindu-border-grey pb-2">
                    <Link href={col.href} className="hover:text-bindu-orange transition-colors">{col.title}</Link>
                  </h4>
                  <ul className="space-y-3">
                    {col.links.map((l) => (
                      <li key={l.href + l.label}>
                        <Link href={l.href} className={`text-xs transition-colors ${l.accent ? "text-bindu-orange hover:text-bindu-navy" : "text-bindu-text-muted hover:text-bindu-navy"}`}>
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <>
      <div className="bg-bindu-navy text-bindu-white text-center py-2 px-4 text-[10px] md:text-xs font-semibold tracking-widest uppercase flex justify-center items-center gap-4">
        {activeFlashSale && flashCountdown ? (
          <span>{activeFlashSale.name} LIVE — Ends in {flashCountdown}</span>
        ) : (
          <span>{storeTagline}</span>
        )}
        {freeShippingThreshold && (
          <span className="text-bindu-border-grey hidden md:inline">FREE SHIPPING ABOVE ৳{freeShippingThreshold.toLocaleString()}</span>
        )}
      </div>

      <header className="sticky top-0 z-50 w-full bg-bindu-white border-b border-bindu-border-grey">
        <div className="container mx-auto px-4 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center shrink-0 group" aria-label="Bindu Premium home">
            <Image
              src="/brand/logo.png"
              alt="Bindu Premium"
              width={140}
              height={40}
              className="object-contain w-28 md:w-36 h-auto group-hover:opacity-80 transition-opacity"
              priority
            />
          </Link>

          <nav aria-label="Main" className="hidden lg:flex items-center gap-8 xl:gap-10 h-full">
            <Link href="/new-arrivals" className={navLink("/new-arrivals")}>New</Link>
            {menuTrigger("winter", "/winter", "Winter", true)}
            {menuTrigger("shop", "/shop", "Shop")}
            <Link href="/gifting" className={`${navLink("/gifting", true)} inline-flex items-center gap-1.5`}>
              <Gift className="w-3.5 h-3.5 text-bindu-orange" aria-hidden="true" />
              Gifting
            </Link>
            <Link href="/stores" className={`${navLink("/stores", true)} inline-flex items-center gap-1.5`}>
              <MapPin className="w-3.5 h-3.5 text-bindu-orange" aria-hidden="true" />
              Stores
            </Link>
            <Link href="/sale" className={`${linkBase} ${active("/sale") ? "text-bindu-orange" : "text-bindu-orange hover:text-bindu-navy"}`}>Sale</Link>
          </nav>

          <div className="flex items-center gap-4 md:gap-5 shrink-0">
            <button onClick={() => setSearchOpen(true)} className="text-bindu-navy hover:text-bindu-orange transition-colors flex items-center gap-2 group cursor-pointer" aria-label="Search">
              <Search className="w-5 h-5" strokeWidth={2} />
              <span className="text-[11px] font-bold uppercase tracking-widest hidden xl:inline-block mt-0.5">Search</span>
              <kbd className="hidden 2xl:inline-flex items-center text-[9px] font-mono font-bold text-bindu-text-muted bg-bindu-light-grey border border-bindu-border-grey px-1.5 py-0.5 rounded group-hover:border-bindu-orange group-hover:text-bindu-orange transition-colors">
                ⌘K
              </kbd>
            </button>

            <Link href="/login" className="hidden md:flex text-bindu-navy hover:text-bindu-orange transition-colors items-center gap-2" aria-label="Account">
              <User className="w-5 h-5" strokeWidth={2} />
              <span className="text-[11px] font-bold uppercase tracking-widest hidden xl:inline-block mt-0.5">Account</span>
            </Link>

            <PremiumCartDrawer itemCount={itemCount} freeShippingThreshold={freeShippingThreshold ?? undefined} />

            <button onClick={() => setMobileOpen(true)} className="lg:hidden text-bindu-navy" aria-label="Open menu" aria-expanded={mobileOpen}>
              <Menu className="w-6 h-6" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      {searchOpen && <SearchModal onClose={() => setSearchOpen(false)} />}

      {mobileOpen && (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[100] lg:hidden flex flex-col bg-bindu-white animate-in fade-in duration-200">
          <div className="flex items-center justify-between px-4 h-16 border-b border-bindu-border-grey shrink-0">
            <Image src="/brand/logo.png" alt="Bindu Premium" width={120} height={34} className="object-contain w-24 h-auto" />
            <button onClick={() => setMobileOpen(false)} className="text-bindu-navy p-1" aria-label="Close menu">
              <X className="w-6 h-6" strokeWidth={2} />
            </button>
          </div>

          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6 py-8 flex flex-col gap-6">
            <Link href="/new-arrivals" className="text-lg font-heading font-medium text-bindu-navy">New</Link>

            <div className="flex flex-col gap-4">
              <button onClick={() => setMobileSection(mobileSection === "winter" ? null : "winter")} aria-expanded={mobileSection === "winter"} className="flex items-center justify-between text-lg font-heading font-medium text-bindu-orange">
                <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-bindu-orange" aria-hidden="true" />Winter 26/27</span>
                <ChevronDown className={`w-5 h-5 transition-transform ${mobileSection === "winter" ? "rotate-180" : ""}`} />
              </button>
              {mobileSection === "winter" && (
                <div className="flex flex-col gap-4 pl-4 border-l border-bindu-border-grey">
                  <Link href="/winter" className="text-sm font-bold uppercase tracking-widest text-bindu-navy">All Winter</Link>
                  {WINTER_CATEGORIES.map((c) => (
                    <Link key={c.slug} href={`/category/${c.slug}`} className="text-sm font-bold uppercase tracking-widest text-bindu-text-muted hover:text-bindu-navy">{c.label}</Link>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4">
              <button onClick={() => setMobileSection(mobileSection === "shop" ? null : "shop")} aria-expanded={mobileSection === "shop"} className="flex items-center justify-between text-lg font-heading font-medium text-bindu-navy">
                Shop <ChevronDown className={`w-5 h-5 transition-transform ${mobileSection === "shop" ? "rotate-180" : ""}`} />
              </button>
              {mobileSection === "shop" && (
                <div className="flex flex-col gap-4 pl-4 border-l border-bindu-border-grey">
                  {SHOP_COLUMNS.flatMap((c) => (c.title === "Discover" ? c.links : [{ label: c.title, href: c.href }])).map((l) => (
                    <Link key={l.href + l.label} href={l.href} className="text-sm font-bold uppercase tracking-widest text-bindu-text-muted hover:text-bindu-navy">{l.label}</Link>
                  ))}
                </div>
              )}
            </div>

            <Link href="/gifting" className="text-lg font-heading font-medium text-bindu-orange flex items-center gap-2">
              <Gift className="w-5 h-5" aria-hidden="true" /> Gifting &amp; E-Gift Cards
            </Link>
            <Link href="/stores" className="text-lg font-heading font-medium text-bindu-navy flex items-center gap-2">
              <MapPin className="w-5 h-5 text-bindu-orange" aria-hidden="true" /> Our Outlets
              <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-text-muted">{RETAIL_OUTLETS.length} retail</span>
            </Link>
            <Link href="/sale" className="text-lg font-heading font-medium text-bindu-orange">Sale</Link>

            <div className="mt-2 pt-6 border-t border-bindu-border-grey flex flex-col gap-5">
              {MOBILE_SECONDARY.map((l) => (
                <Link key={l.href} href={l.href} className="text-base font-heading font-medium text-bindu-navy">{l.label}</Link>
              ))}
            </div>
          </nav>

          <div className="px-6 py-4 bg-bindu-light-grey shrink-0">
            <p className="text-[10px] font-bold text-bindu-text-muted uppercase tracking-widest">{storeTagline}</p>
          </div>
        </div>
      )}
    </>
  )
}
