import Image from "next/image"
import OutletsExplorer from "@/components/store/OutletsExplorer"
import { OUTLETS, RETAIL_DISTRICTS, RETAIL_OUTLETS, WHOLESALE_OUTLETS, mapsUrl } from "@/lib/outlets"

export const metadata = {
  title: "Our Outlets | Bindu Premium",
  description:
    "Visit Bindu Premium outlets in Sylhet, Cox's Bazar (including Teknaf), Jessore, Noakhali, Barishal and Narayanganj (Mograpara, Sonargaon), plus our wholesale outlets in Dhaka at Aziz Super Market, Shahbag and City Plaza, Fulbaria.",
}

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": OUTLETS.map((o) => ({
    "@type": "ClothingStore",
    name: `Bindu Premium — ${o.name}`,
    brand: { "@type": "Brand", name: "Bindu Premium" },
    telephone: o.phones[0] ? `+880${o.phones[0].replace(/^0/, "")}` : undefined,
    address: { "@type": "PostalAddress", streetAddress: o.address, addressLocality: o.area ?? o.district, addressRegion: o.district, addressCountry: "BD" },
    hasMap: mapsUrl(o),
  })),
}

export default function StoreLocatorPage() {
  return (
    <div className="bg-bindu-light-grey min-h-screen pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="relative bg-bindu-navy text-bindu-white overflow-hidden">
        <Image
          src="/photoshoot/hero/group-hoodies-162.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_30%] opacity-25"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 py-20 md:py-28 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-bindu-orange mb-4">Visit Our Outlets</p>
          <h1 className="text-4xl md:text-6xl font-heading font-bold uppercase tracking-tight">Find Bindu Near You</h1>
          <p className="mt-5 text-sm md:text-base text-bindu-white/80 max-w-xl mx-auto">
            Try the Winter 26/27 collection in person at our retail outlets across Bangladesh, or visit our wholesale outlets in Dhaka.
          </p>
          <dl className="mt-10 grid grid-cols-3 max-w-md mx-auto gap-4">
            {[
              [String(RETAIL_OUTLETS.length), "Retail outlets"],
              [String(RETAIL_DISTRICTS.length), "Retail districts"],
              [String(WHOLESALE_OUTLETS.length), "Wholesale outlets"],
            ].map(([n, label]) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="text-3xl font-heading font-bold text-bindu-white">{n}</dd>
                <p className="text-[10px] font-bold uppercase tracking-widest text-bindu-white/60 mt-1">{label}</p>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 pt-12">
        <OutletsExplorer retail={RETAIL_OUTLETS} wholesale={WHOLESALE_OUTLETS} districts={RETAIL_DISTRICTS} />
      </section>
    </div>
  )
}
