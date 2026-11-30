import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight, MapPin, Navigation, Phone } from "lucide-react"
import { OUTLETS, getOutlet, mapsUrl, telHref } from "@/lib/outlets"

export const dynamicParams = false

export function generateStaticParams() {
  return OUTLETS.map((o) => ({ slug: o.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const outlet = getOutlet((await params).slug)
  if (!outlet) return { title: "Outlet not found | Bindu Premium" }
  return {
    title: `${outlet.name}, ${outlet.district} | Bindu Premium`,
    description: `Visit Bindu Premium in ${outlet.district} at ${outlet.address}.`,
  }
}

export default async function StoreDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const outlet = getOutlet((await params).slug)
  if (!outlet) notFound()

  const sameDistrict = OUTLETS.filter((o) => o.district === outlet.district && o.slug !== outlet.slug)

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

          <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.3em] text-bindu-white/60">
            {outlet.kind === "wholesale" ? "Wholesale" : "Retail"} outlet · District
          </p>
          <p className="mt-2 inline-flex items-center gap-3 text-4xl md:text-6xl font-heading font-bold uppercase tracking-tight text-bindu-orange">
            <MapPin className="w-8 h-8 md:w-12 md:h-12" aria-hidden="true" />
            {outlet.district}
          </p>
          <h1 className="mt-4 text-2xl md:text-3xl font-heading font-bold uppercase tracking-tight">{outlet.name}</h1>
          {outlet.area && <p className="mt-1 text-sm font-bold uppercase tracking-widest text-bindu-white/70">{outlet.area}</p>}
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 -mt-8">
        <div className="bg-white border border-bindu-border-grey p-8 md:p-10 shadow-sm space-y-8">
          <div className="flex items-start gap-4">
            <MapPin className="w-6 h-6 text-bindu-orange mt-1 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-xs font-bold uppercase tracking-widest text-bindu-navy mb-2">Address</h2>
              <p className="text-lg text-bindu-text-dark leading-relaxed">{outlet.address}</p>
              <p className="text-sm text-bindu-text-muted mt-1">Bangladesh</p>
            </div>
          </div>

          {outlet.phones.length > 0 && (
            <div className="flex items-start gap-4">
              <Phone className="w-6 h-6 text-bindu-orange mt-1 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-bindu-navy mb-2">Contact</h2>
                <ul className="space-y-1">
                  {outlet.phones.map((p) => (
                    <li key={p}>
                      <a href={telHref(p)} className="text-lg font-semibold text-bindu-navy hover:text-bindu-orange transition-colors">
                        {p}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={mapsUrl(outlet)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-bindu-orange text-bindu-white px-8 py-4 text-xs font-bold uppercase tracking-widest hover:bg-bindu-navy transition-colors"
            >
              <Navigation className="w-4 h-4" aria-hidden="true" /> Get Directions
            </a>
            {outlet.phones[0] && (
              <a
                href={telHref(outlet.phones[0])}
                className="inline-flex items-center gap-2 border border-bindu-navy text-bindu-navy px-8 py-4 text-xs font-bold uppercase tracking-widest hover:bg-bindu-navy hover:text-bindu-white transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" /> Call Now
              </a>
            )}
          </div>
        </div>

        {sameDistrict.length > 0 && (
          <div className="mt-12">
            <h2 className="text-xs font-bold uppercase tracking-widest text-bindu-navy mb-4">
              Also in <span className="text-bindu-orange">{outlet.district}</span> district
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {sameDistrict.map((o) => (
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
