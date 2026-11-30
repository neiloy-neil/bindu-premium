import Link from "next/link"
import Image from "next/image"
import { ArrowUpRight } from "lucide-react"
import { WINTER_CATEGORIES, type WinterCategory } from "@/components/premium/winterData"

const EXISTING_CATEGORIES = [
  { label: "Panjabi", href: "/category/panjabi" },
  { label: "Polo", href: "/category/polo" },
  { label: "T-Shirts", href: "/category/t-shirts" },
  { label: "Shirts", href: "/category/shirts" },
  { label: "Accessories", href: "/category/accessories" },
]

// Tile layout on the 4-column desktop grid: blazers 2x2, jackets 2x1, the rest 1x1.
const TILE_CLASS: Record<string, string> = {
  blazers: "md:col-span-2 md:row-span-2",
  jackets: "md:col-span-2",
}

function Tile({ cat }: { cat: WinterCategory }) {
  const isLarge = cat.slug === "blazers"
  const isWide = cat.slug === "jackets"
  const image = isWide && cat.wideImage ? cat.wideImage : cat.image
  const sizes = isLarge
    ? "(max-width: 768px) 100vw, 50vw"
    : isWide
      ? "(max-width: 768px) 100vw, 50vw"
      : "(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"

  return (
    <Link
      href={`/category/${cat.slug}`}
      className={`relative overflow-hidden group bg-bindu-light-grey border border-bindu-border-grey rounded-3xl ${TILE_CLASS[cat.slug] ?? ""}`}
    >
      <Image
        src={image}
        alt={`${cat.label} — Winter Collection 26/27`}
        fill
        sizes={sizes}
        style={{ objectPosition: isWide ? "50% 40%" : cat.position }}
        className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/90 via-bindu-navy/25 to-transparent" />

      {isLarge && (
        <div className="absolute top-5 left-5 z-10">
          <span className="bg-bindu-white/90 backdrop-blur-md text-bindu-navy text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full">
            Winter 26/27
          </span>
        </div>
      )}

      <div className={`absolute z-10 text-white flex items-end justify-between ${isLarge ? "bottom-6 left-6 right-6" : "bottom-5 left-5 right-5"}`}>
        <div>
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-bindu-orange block mb-1">
            {cat.kicker}
          </span>
          <h3 className={`font-heading font-black uppercase tracking-tight ${isLarge ? "text-3xl sm:text-4xl lg:text-5xl" : "text-xl md:text-2xl"}`}>
            {cat.label}
          </h3>
          {isLarge && <p className="text-xs text-white/80 max-w-sm mt-2 hidden sm:block">{cat.blurb}</p>}
        </div>
        <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center group-hover:bg-bindu-orange group-hover:border-bindu-orange transition-all duration-300 shrink-0">
          <ArrowUpRight className="w-4 h-4 text-white" />
        </div>
      </div>
    </Link>
  )
}

export default function CategoryBentoGrid() {
  const order = ["blazers", "jackets", "puffers", "hoodies", "sweatshirts", "tracksuits-co-ords", "sweaters"]
  const cats = order.map((slug) => WINTER_CATEGORIES.find((c) => c.slug === slug)!).filter(Boolean)

  return (
    <section className="py-20 bg-bindu-white" aria-label="Winter category grid">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-bindu-orange block mb-2">
              Winter Collection 26/27
            </span>
            <h2 className="font-heading text-3xl md:text-5xl font-bold text-bindu-navy uppercase tracking-tight">
              Explore By Category
            </h2>
          </div>
          <Link
            href="/winter"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-bindu-navy border-b border-bindu-navy pb-1 hover:text-bindu-orange hover:border-bindu-orange transition-colors"
          >
            <span>View The Collection</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 auto-rows-[320px] md:auto-rows-[300px] lg:auto-rows-[320px]">
          {cats.map((cat) => (
            <Tile key={cat.slug} cat={cat} />
          ))}

          <Link
            href="/winter"
            className="relative overflow-hidden group rounded-3xl bg-bindu-navy text-white flex flex-col justify-between p-6 hover:bg-bindu-orange transition-colors duration-300"
          >
            <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-orange group-hover:text-white transition-colors">
              Everything In One Place
            </span>
            <div>
              <h3 className="font-heading font-black text-2xl md:text-3xl uppercase tracking-tight leading-tight">
                Shop All
                <br />
                Winter 26/27
              </h3>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest">
                Explore <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[11px] font-bold uppercase tracking-widest text-bindu-text-muted">
          <span>Also shop:</span>
          {EXISTING_CATEGORIES.map((c) => (
            <Link key={c.href} href={c.href} className="text-bindu-navy hover:text-bindu-orange transition-colors border-b border-transparent hover:border-bindu-orange">
              {c.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
