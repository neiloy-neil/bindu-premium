"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { ArrowRight, MapPin, Navigation, Phone, Search } from "lucide-react"
import { mapsUrl, telHref, type Outlet } from "@/lib/outlets"

type Tab = "retail" | "wholesale"

function OutletCard({ outlet }: { outlet: Outlet }) {
  return (
    <article className="group relative flex flex-col bg-white border border-bindu-border-grey p-6 hover:border-bindu-navy transition-colors">
      <span className="absolute left-0 top-0 h-full w-1 bg-bindu-orange scale-y-0 origin-top group-hover:scale-y-100 transition-transform" aria-hidden="true" />

      <div className="flex items-center justify-between gap-3 mb-4">
        <span className="inline-flex items-center gap-1.5 bg-bindu-orange text-bindu-white px-3 py-1 text-[11px] font-bold uppercase tracking-widest">
          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
          {outlet.district}
        </span>
        {outlet.detail && (
          <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy bg-bindu-light-grey border border-bindu-border-grey px-2 py-0.5">
            {outlet.detail}
          </span>
        )}
      </div>

      <h3 className="text-lg font-heading font-bold text-bindu-navy uppercase tracking-tight">{outlet.name}</h3>
      {outlet.area && <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-bindu-text-muted">{outlet.area}</p>}

      <p className="mt-4 text-sm text-bindu-text-muted leading-relaxed">{outlet.address}</p>

      {outlet.phones.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          {outlet.phones.map((p) => (
            <a key={p} href={telHref(p)} className="inline-flex items-center gap-2 text-sm font-semibold text-bindu-navy hover:text-bindu-orange transition-colors">
              <Phone className="w-4 h-4 text-bindu-orange" aria-hidden="true" />
              {p}
            </a>
          ))}
        </p>
      )}

      <div className="mt-6 pt-4 border-t border-bindu-border-grey flex items-center justify-between gap-4">
        <a
          href={mapsUrl(outlet)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-bindu-orange hover:text-bindu-navy transition-colors"
        >
          <Navigation className="w-4 h-4" aria-hidden="true" /> Directions
        </a>
        <Link
          href={`/stores/${outlet.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-bindu-navy hover:text-bindu-orange transition-colors"
        >
          Details <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

export default function OutletsExplorer({
  retail,
  wholesale,
  districts,
}: {
  retail: Outlet[]
  wholesale: Outlet[]
  districts: string[]
}) {
  const [tab, setTab] = useState<Tab>("retail")
  const [district, setDistrict] = useState<string>("All")
  const [query, setQuery] = useState("")

  const list = tab === "retail" ? retail : wholesale

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return list.filter((o) => {
      if (tab === "retail" && district !== "All" && o.district !== district) return false
      if (!q) return true
      return `${o.name} ${o.district} ${o.area ?? ""} ${o.address} ${o.phones.join(" ")}`.toLowerCase().includes(q)
    })
  }, [list, tab, district, query])

  const groups = useMemo(() => {
    const order = Array.from(new Set(list.map((o) => o.district)))
    return order
      .map((d) => ({ district: d, items: filtered.filter((o) => o.district === d) }))
      .filter((g) => g.items.length > 0)
  }, [list, filtered])

  return (
    <div>
      <div role="tablist" aria-label="Outlet type" className="flex gap-2 mb-6">
        {(["retail", "wholesale"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => {
              setTab(t)
              setDistrict("All")
            }}
            className={`px-5 py-3 text-xs font-bold uppercase tracking-widest border transition-colors ${
              tab === t
                ? "bg-bindu-navy text-bindu-white border-bindu-navy"
                : "bg-white text-bindu-navy border-bindu-border-grey hover:border-bindu-navy"
            }`}
          >
            {t === "retail" ? `Retail (${retail.length})` : `Wholesale (${wholesale.length})`}
          </button>
        ))}
      </div>

      <div className="bg-white border border-bindu-border-grey p-4 md:p-6 mb-10 space-y-4">
        <label className="relative block">
          <span className="sr-only">Search outlets</span>
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-bindu-text-muted w-5 h-5" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by district, area, landmark or phone number..."
            className="w-full bg-bindu-light-grey h-12 pl-12 pr-4 outline-none text-bindu-navy placeholder:text-bindu-text-muted focus:ring-2 focus:ring-bindu-orange/40"
          />
        </label>

        {tab === "retail" && (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-bindu-text-muted mb-2">District</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by district">
              {["All", ...districts].map((d) => (
                <button
                  key={d}
                  onClick={() => setDistrict(d)}
                  aria-pressed={district === d}
                  className={`px-4 py-2 text-[11px] font-bold uppercase tracking-widest border transition-colors ${
                    district === d
                      ? "bg-bindu-orange text-bindu-white border-bindu-orange"
                      : "bg-white text-bindu-navy border-bindu-border-grey hover:border-bindu-orange hover:text-bindu-orange"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "location" : "locations"}
      </p>

      {groups.length > 0 ? (
        <div className="space-y-14">
          {groups.map((g) => (
            <section key={g.district} aria-labelledby={`district-${g.district}`}>
              <div className="flex items-end justify-between gap-4 mb-6 pb-3 border-b-2 border-bindu-navy">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-bindu-orange">District</p>
                  <h2 id={`district-${g.district}`} className="text-3xl md:text-4xl font-heading font-bold uppercase tracking-tight text-bindu-navy">
                    {g.district}
                  </h2>
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-bindu-text-muted">
                  {g.items.length} {g.items.length === 1 ? "location" : "locations"}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {g.items.map((o) => (
                  <OutletCard key={o.slug} outlet={o} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-bindu-border-grey p-12 text-center">
          <p className="text-bindu-navy font-heading font-bold uppercase tracking-tight mb-2">No outlets match your search</p>
          <button
            onClick={() => {
              setQuery("")
              setDistrict("All")
            }}
            className="text-xs font-bold uppercase tracking-widest text-bindu-orange hover:text-bindu-navy transition-colors"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  )
}
