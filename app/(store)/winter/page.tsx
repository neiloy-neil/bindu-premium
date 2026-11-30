import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import prisma from "@/lib/prisma"
import { serialize } from "@/lib/utils"
import PremiumProductCard from "@/components/premium/ProductCard"
import { WINTER_CATEGORIES } from "@/components/premium/winterData"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Winter Collection 26/27",
  description:
    "Blazers, jackets, puffers, hoodies, sweatshirts, tracksuits and sweaters. Shop the Bindu Premium Winter Collection 26/27.",
}

const GALLERY = [
  { src: "/photoshoot/hero/jacket-leather-43.webp", alt: "Brown leather jacket", slug: "jackets" },
  { src: "/photoshoot/hero/blazer-black-242.webp", alt: "Black blazer with a striped knit", slug: "blazers" },
  { src: "/photoshoot/hero/hoodie-maroon-156.webp", alt: "Maroon hoodie", slug: "hoodies" },
  { src: "/photoshoot/hero/tracksuit-camel-128.webp", alt: "Camel tracksuit set", slug: "tracksuits-co-ords" },
  { src: "/photoshoot/hero/puffer-white-101.webp", alt: "White puffer jacket", slug: "puffers" },
  { src: "/photoshoot/hero/sweater-split-186.webp", alt: "Brown and white split knit sweater", slug: "sweaters" },
]

export default async function WinterPage() {
  const slugs = WINTER_CATEGORIES.map((c) => c.slug)
  const products = await prisma.product
    .findMany({
      where: { isActive: true, category: { slug: { in: slugs } } },
      include: { category: true, images: true, variants: true },
      orderBy: { createdAt: "desc" },
      take: 24,
    })
    .catch(() => [])

  return (
    <div className="w-full bg-bindu-white">
      {/* Hero */}
      <section className="relative bg-bindu-navy text-bindu-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[520px]">
          <div className="relative z-10 order-2 lg:order-1 py-16 md:py-24 px-4 lg:px-12 flex flex-col justify-center space-y-5 text-center lg:text-left">
            <span className="text-[11px] font-bold uppercase tracking-widest text-bindu-orange">New Season Is Here</span>
            <h1 className="font-heading text-5xl md:text-7xl font-black uppercase tracking-tighter leading-[0.95]">
              Winter
              <br />
              Collection 26/27
            </h1>
            <p className="text-sm md:text-base text-white/85 max-w-md mx-auto lg:mx-0 leading-relaxed">
              Blazers, jackets, puffers, hoodies, sweatshirts, co-ords and sweaters. Everything for the cold season.
            </p>
            <div className="flex flex-wrap justify-center lg:justify-start gap-3 pt-2">
              <a
                href="#shop-winter"
                className="inline-flex items-center gap-2 bg-bindu-orange hover:bg-bindu-white text-white hover:text-bindu-navy text-xs font-bold uppercase tracking-widest px-10 py-4 transition-colors"
              >
                Shop The Collection <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                href="/lookbook"
                className="inline-flex items-center border border-white/40 hover:bg-white/10 text-white text-xs font-bold uppercase tracking-widest px-10 py-4 transition-colors"
              >
                View Lookbook
              </Link>
            </div>
          </div>
          <div className="relative order-1 lg:order-2 h-96 lg:h-auto">
            <Image
              src="/photoshoot/hero/group-puffers-116.webp"
              alt="Three models in Bindu winter puffer jackets"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              style={{ objectPosition: "50% 30%" }}
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/60 via-transparent to-transparent lg:bg-gradient-to-r lg:from-bindu-navy lg:via-transparent lg:to-transparent" />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-20 bg-bindu-light-grey">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="mb-10 text-center md:text-left">
            <span className="text-[11px] font-bold uppercase tracking-widest text-bindu-orange block mb-2">Shop By Category</span>
            <h2 className="font-heading text-3xl md:text-5xl font-bold text-bindu-navy uppercase tracking-tight">The Winter Range</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-6">
            {WINTER_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="group relative aspect-[3/4] overflow-hidden bg-bindu-white border border-bindu-border-grey"
              >
                <Image
                  src={cat.image}
                  alt={`${cat.label} — Winter Collection 26/27`}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  style={{ objectPosition: cat.position }}
                  className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/85 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-orange block">{cat.kicker}</span>
                    <h3 className="font-heading font-bold text-lg md:text-xl uppercase tracking-tight">{cat.label}</h3>
                  </div>
                  <ArrowUpRight className="w-5 h-5 shrink-0 group-hover:text-bindu-orange transition-colors" />
                </div>
              </Link>
            ))}
            <Link
              href="/lookbook"
              className="group relative aspect-[3/4] bg-bindu-navy text-white p-5 flex flex-col justify-between hover:bg-bindu-orange transition-colors"
            >
              <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-orange group-hover:text-white transition-colors">Get The Look</span>
              <div>
                <h3 className="font-heading font-black text-xl md:text-2xl uppercase tracking-tight leading-tight">Winter Lookbook</h3>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest">
                  Explore <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Products */}
      <section id="shop-winter" className="py-20 bg-bindu-white scroll-mt-24">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between md:items-end mb-12 gap-4">
            <div>
              <h2 className="font-heading text-3xl md:text-5xl font-bold text-bindu-navy uppercase tracking-tight">Shop Winter</h2>
              <p className="text-xs uppercase tracking-widest text-bindu-text-muted mt-3">
                {products.length > 0 ? `${products.length} pieces` : "Pieces landing soon"}
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-block self-start md:self-auto border-b border-bindu-navy text-bindu-navy text-xs font-bold uppercase tracking-widest pb-1 hover:text-bindu-orange hover:border-bindu-orange transition-colors"
            >
              View Full Catalogue
            </Link>
          </div>

          {products.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-8">
              {serialize(products).map((product: any) => (
                <PremiumProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-bindu-border-grey bg-bindu-light-grey px-6 py-14 text-center">
              <h3 className="font-heading text-2xl font-bold text-bindu-navy uppercase tracking-tight">The collection is being loaded in</h3>
              <p className="text-sm text-bindu-text-muted max-w-md mx-auto mt-3 leading-relaxed">
                New winter pieces are arriving in the store shortly. Browse the categories above, or visit one of our outlets to see them in person.
              </p>
              <Link
                href="/stores"
                className="inline-block mt-6 bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest px-8 py-4 transition-colors"
              >
                Visit Our Outlets
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Photo strip */}
      <section className="py-20 bg-bindu-light-grey">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between md:items-end mb-10 gap-4">
            <h2 className="font-heading text-3xl md:text-5xl font-bold text-bindu-navy uppercase tracking-tight">The Winter Edit</h2>
            <Link
              href="/lookbook"
              className="inline-block self-start md:self-auto border-b border-bindu-navy text-bindu-navy text-xs font-bold uppercase tracking-widest pb-1 hover:text-bindu-orange hover:border-bindu-orange transition-colors"
            >
              Open The Lookbook
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            {GALLERY.map((g) => (
              <Link key={g.src} href={`/category/${g.slug}`} className="group relative aspect-[3/4] overflow-hidden bg-bindu-white">
                <Image
                  src={g.src}
                  alt={g.alt}
                  fill
                  sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
