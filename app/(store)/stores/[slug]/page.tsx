import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, MapPin, Navigation } from "lucide-react"
import { OUTLETS, getOutlet, mapsUrl } from "@/lib/outlets"

export const dynamicParams = false

export function generateStaticParams() {
  return OUTLETS.map((o) => ({ slug: o.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const outlet = getOutlet((await params).slug)
  if (!outlet) return { title: "Outlet not found | Bindu Premium" }
  return {
    title: `${outlet.name}, ${outlet.city} | Bindu Premium`,
    description: `Visit Bindu Premium at ${outlet.address}.`,
  }
}

export default async function StoreDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const outlet = getOutlet((await params).slug)
  if (!outlet) notFound()

  const sameCity = OUTLETS.filter((o) => o.city === outlet.city && o.slug !== outlet.slug)

  return (
    <div className="bg-bindu-light-grey min-h-screen pb-24">
      <section className="bg-bindu-navy text-bindu-white">
        <div className="max-w-4xl mx-auto px-4 py-16 md:py-24">
          <Link
            href="/stores"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-bindu-white/80 hover:text-bindu-orange transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" /> All Outlets
          </Link>
          <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.3em] text-bindu-orange">
            {outlet.city} · {outlet.kind === "wholesale" ? "Wholesale" : "Retail"}
          </p>
          <h1 className="mt-3 text-4xl md:text-5xl font-heading font-bold uppercase tracking-tight">{outlet.name}</h1>
          {outlet.detail && outlet.kind === "retail" && (
            <p className="mt-2 text-sm font-bold uppercase tracking-widest text-bindu-white/70">{outlet.detail}</p>
          )}
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 -mt-8">
        <div className="bg-white border border-bindu-border-grey p-8 md:p-10 shadow-sm">
          <div className="flex items-start gap-4">
            <MapPin className="w-6 h-6 text-bindu-orange mt-1 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-bindu-navy mb-2">Address</h2>
              <p className="text-lg text-bindu-text-dark leading-relaxed">{outlet.address}</p>
              <p className="text-sm text-bindu-text-muted mt-1">Bangladesh</p>
            </div>
          </div>
          <a
            href={mapsUrl(outlet)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-2 bg-bindu-orange text-bindu-white px-8 py-4 text-xs font-bold uppercase tracking-widest hover:bg-bindu-navy transition-colors"
          >
            <Navigation className="w-4 h-4" aria-hidden="true" /> Get Directions
          </a>
        </div>

        {sameCity.length > 0 && (
          <div className="mt-12">
            <h2 className="text-xs font-bold uppercase tracking-widest text-bindu-navy mb-4">Also in {outlet.city}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {sameCity.map((o) => (
                <Link
                  key={o.slug}
                  href={`/stores/${o.slug}`}
                  className="group bg-white border border-bindu-border-grey p-5 hover:border-bindu-navy transition-colors flex items-center justify-between gap-4"
                >
                  <span>
                    <span className="block font-heading font-bold text-bindu-navy uppercase tracking-tight">{o.name}</span>
                    <span className="block text-xs text-bindu-text-muted mt-1">{o.address}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-bindu-orange shrink-0 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
