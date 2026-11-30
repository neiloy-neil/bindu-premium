"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import ShopTheLook, { StyledLook } from "@/components/premium/ShopTheLook"
import { Sparkles, ArrowRight, Layers, Compass } from "lucide-react"

const CAPSULES_DATA: Record<string, { title: string; subtitle: string; description: string; looks: StyledLook[] }> = {
  heritage: {
    title: "Capsule 01 — The Heritage Arc",
    subtitle: "Modern Traditional & Festive Menswear",
    description: "Impeccable drape, premium jacquard cotton, and tailored comfort. Designed for festive gatherings, Jummah elegance, and timeless poise.",
    looks: [
      {
        id: "look-h1",
        title: "The Royal Midnight Ensemble",
        subtitle: "Signature Navy Jacquard with Crisp White Pyjama",
        capsule: "Heritage Panjabi",
        image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?q=80&w=1600&auto=format&fit=crop",
        description: "A tailored midnight navy panjabi paired with tailored white cotton trousers, delivering unmatched festive refinement.",
        items: [
          {
            id: "prod-panjabi-01",
            name: "Minimalist Jacquard Panjabi (Navy)",
            slug: "minimalist-panjabi",
            price: 2450,
            image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?q=80&w=800&auto=format&fit=crop",
            category: "Panjabi",
            x: 50,
            y: 38,
            sizes: ["M", "L", "XL", "XXL"],
          },
          {
            id: "prod-trouser-01",
            name: "Tailored Cotton Pajama (White)",
            slug: "tailored-cotton-pajama",
            price: 1150,
            image: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?q=80&w=800&auto=format&fit=crop",
            category: "Bottoms",
            x: 50,
            y: 78,
            sizes: ["M", "L", "XL"],
          },
        ],
      },
      {
        id: "look-h2",
        title: "The Ivory Linen Silhouette",
        subtitle: "Breathable Combed Weave for Day Festivities",
        capsule: "Heritage Panjabi",
        image: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?q=80&w=1600&auto=format&fit=crop",
        description: "Ultra-fine ivory cotton panjabi woven for all-day comfort in warm Bangladeshi weather.",
        items: [
          {
            id: "prod-panjabi-02",
            name: "Signature Ivory Embroidered Panjabi",
            slug: "signature-ivory-panjabi",
            price: 2650,
            image: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?q=80&w=800&auto=format&fit=crop",
            category: "Panjabi",
            x: 48,
            y: 42,
            sizes: ["S", "M", "L", "XL"],
          },
        ],
      },
    ],
  },
  everyday: {
    title: "Capsule 02 — The Everyday Standard",
    subtitle: "Engineered Pique Polos & Supima Cotton",
    description: "200 GSM honeycomb pique cotton engineered with anti-roll collars and high color-fastness for daily effortless sophistication.",
    looks: [
      {
        id: "look-e1",
        title: "Monochrome Executive Polo Set",
        subtitle: "Black Pique Polo with Slim Fit Chinos",
        capsule: "Everyday Polos",
        image: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?q=80&w=1600&auto=format&fit=crop",
        description: "Versatile, breathable, and sharp. Transition seamlessly from high-stakes meetings to casual dinners.",
        items: [
          {
            id: "prod-polo-01",
            name: "Signature 200 GSM Pique Polo (Onyx)",
            slug: "signature-pique-polo",
            price: 1250,
            image: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?q=80&w=800&auto=format&fit=crop",
            category: "Polo",
            x: 48,
            y: 35,
            sizes: ["M", "L", "XL", "XXL"],
          },
          {
            id: "prod-chino-01",
            name: "Stretch Flex Chino (Charcoal)",
            slug: "stretch-flex-chino",
            price: 1850,
            image: "https://images.unsplash.com/photo-1503341338985-c0477be52513?q=80&w=800&auto=format&fit=crop",
            category: "Bottoms",
            x: 52,
            y: 75,
            sizes: ["30", "32", "34", "36"],
          },
        ],
      },
      {
        id: "look-e2",
        title: "The Weekend Supima Casual",
        subtitle: "Heavyweight Relaxed Fit Graphic Tee",
        capsule: "Everyday Tees",
        image: "https://images.unsplash.com/photo-1516826957135-700dedea698c?q=80&w=1600&auto=format&fit=crop",
        description: "220 GSM heavyweight combed cotton graphic tee built to endure daily wear with maximum comfort.",
        items: [
          {
            id: "prod-tee-01",
            name: "The Essential Heavyweight T-Shirt",
            slug: "essential-heavyweight-t-shirt",
            price: 850,
            image: "https://images.unsplash.com/photo-1516826957135-700dedea698c?q=80&w=800&auto=format&fit=crop",
            category: "T-Shirt",
            x: 50,
            y: 40,
            sizes: ["S", "M", "L", "XL"],
          },
        ],
      },
    ],
  },
  streetwear: {
    title: "Capsule 03 — Urban Monolith",
    subtitle: "Streetwear Cuts & Modern Graphic Drops",
    description: "Boxy silhouettes, drop shoulders, and screen-printed narrative graphics designed for the modern Dhaka vanguard.",
    looks: [
      {
        id: "look-s1",
        title: "Oversized Cyber-Arc Street Set",
        subtitle: "Drop-Shoulder Tee & Cargo Silhouette",
        capsule: "Urban Drops",
        image: "https://images.unsplash.com/photo-1562157873-818bc0726f68?q=80&w=1600&auto=format&fit=crop",
        description: "Bold back-print graphic typography crafted on premium 230 GSM bio-washed knit.",
        items: [
          {
            id: "prod-street-01",
            name: "Neo-Arc Oversized Graphic Tee",
            slug: "neo-arc-oversized-tee",
            price: 950,
            image: "https://images.unsplash.com/photo-1562157873-818bc0726f68?q=80&w=800&auto=format&fit=crop",
            category: "Streetwear",
            x: 50,
            y: 40,
            sizes: ["M", "L", "XL"],
          },
        ],
      },
    ],
  },
}

export default function LookbookPage() {
  const [activeCapsuleKey, setActiveCapsuleKey] = useState<string>("heritage")
  const currentCapsule = CAPSULES_DATA[activeCapsuleKey]

  const capsuleTabs = [
    { key: "heritage", label: "01. Heritage Panjabi", count: "2 Looks" },
    { key: "everyday", label: "02. Everyday Polos & Tees", count: "2 Looks" },
    { key: "streetwear", label: "03. Urban Streetwear Drops", count: "1 Look" },
  ]

  return (
    <div className="bg-bindu-light-grey min-h-screen pb-32 animate-in fade-in duration-500">
      {/* Editorial Hero Banner */}
      <section className="relative bg-bindu-navy text-bindu-white py-24 md:py-32 px-4 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-bindu-navy/80" />
        <div className="relative z-10 max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur border border-white/20 text-[10px] font-bold uppercase tracking-widest text-bindu-orange">
            <Sparkles className="w-3.5 h-3.5" /> Digital Flagship Lookbook
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-heading font-bold uppercase tracking-tight leading-none">
            The Bindu Edit
          </h1>
          <p className="text-xs md:text-sm text-bindu-border-grey max-w-xl mx-auto uppercase tracking-widest leading-relaxed">
            Curated campaigns, seasonal drops, and interactive styling. Tap any hotspot to shop the exact pieces.
          </p>
        </div>
      </section>

      {/* Capsule Category Navigation Tabs */}
      <section className="sticky top-16 md:top-20 z-30 bg-bindu-white/95 backdrop-blur-md border-b border-bindu-border-grey shadow-xs">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-start md:justify-center gap-2 overflow-x-auto py-3 no-scrollbar">
            {capsuleTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveCapsuleKey(tab.key)}
                className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-2 ${
                  activeCapsuleKey === tab.key
                    ? "bg-bindu-navy text-white shadow-md scale-105"
                    : "bg-bindu-light-grey text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-border-grey/50"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded-full ${
                    activeCapsuleKey === tab.key ? "bg-bindu-orange text-white" : "bg-bindu-border-grey text-bindu-navy"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Capsule Headline & Description */}
      <section className="container mx-auto px-4 lg:px-8 pt-12 pb-6 text-center max-w-3xl">
        <span className="text-[11px] font-bold uppercase tracking-widest text-bindu-orange block mb-2">
          {currentCapsule.subtitle}
        </span>
        <h2 className="text-3xl md:text-4xl font-heading font-bold text-bindu-navy uppercase tracking-tight mb-3">
          {currentCapsule.title}
        </h2>
        <p className="text-xs md:text-sm text-bindu-text-muted leading-relaxed">
          {currentCapsule.description}
        </p>
      </section>

      {/* Interactive Shop The Look Hotspot Engine */}
      <section className="container mx-auto px-4 lg:px-8 max-w-6xl mt-6">
        <ShopTheLook key={activeCapsuleKey} looks={currentCapsule.looks} />
      </section>

      {/* Bottom Conversion CTA */}
      <section className="container mx-auto px-4 lg:px-8 max-w-4xl mt-20 text-center">
        <div className="bg-bindu-white border border-bindu-border-grey rounded-3xl p-8 md:p-12 shadow-sm space-y-4">
          <h3 className="text-2xl md:text-3xl font-heading font-bold text-bindu-navy uppercase tracking-tight">
            Looking for something specific?
          </h3>
          <p className="text-xs md:text-sm text-bindu-text-muted max-w-md mx-auto leading-relaxed">
            Browse our entire collection of luxury panjabis, polos, tees, and accessories.
          </p>
          <div className="pt-2">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-8 py-4 bg-bindu-navy hover:bg-bindu-orange text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md hover:shadow-lg"
            >
              <span>Explore All Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
