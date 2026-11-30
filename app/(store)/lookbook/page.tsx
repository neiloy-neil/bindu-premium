"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import ShopTheLook from "@/components/premium/ShopTheLook"
import { WINTER_CAPSULES } from "@/components/premium/winterLooks"
import { Sparkles, ArrowRight } from "lucide-react"

const CAPSULE_KEYS = ["tailoring", "outerwear", "casual", "sets"] as const

export default function LookbookPage() {
  const [activeCapsuleKey, setActiveCapsuleKey] = useState<(typeof CAPSULE_KEYS)[number]>("tailoring")
  const currentCapsule = WINTER_CAPSULES[activeCapsuleKey]

  const capsuleTabs = CAPSULE_KEYS.map((key, i) => ({
    key,
    label: `0${i + 1}. ${WINTER_CAPSULES[key].title}`,
    count: `${WINTER_CAPSULES[key].looks.length} Looks`,
  }))

  return (
    <div className="bg-bindu-light-grey min-h-screen pb-32 animate-in fade-in duration-500">
      {/* Editorial Hero Banner */}
      <section className="relative bg-bindu-navy text-bindu-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 items-stretch">
          <div className="relative z-10 py-20 md:py-28 px-4 lg:px-12 flex flex-col justify-center space-y-4 text-center lg:text-left">
            <div className="inline-flex self-center lg:self-start items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur border border-white/20 text-[10px] font-bold uppercase tracking-widest text-bindu-orange">
              <Sparkles className="w-3.5 h-3.5" /> Winter Collection 26/27
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-heading font-bold uppercase tracking-tight leading-none">
              The Bindu Edit
            </h1>
            <p className="text-xs md:text-sm text-bindu-border-grey max-w-md mx-auto lg:mx-0 uppercase tracking-widest leading-relaxed">
              Styled looks from the winter shoot. Tap any pin to shop the piece.
            </p>
          </div>
          <div className="relative h-80 lg:h-auto lg:min-h-[460px]">
            <Image
              src="/photoshoot/hero/group-blazers-248.webp"
              alt="Three models in Bindu winter blazers"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              style={{ objectPosition: "50% 30%" }}
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-bindu-navy lg:via-transparent lg:to-transparent" />
          </div>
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
            Browse the full Winter Collection 26/27, or the rest of the catalogue.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href="/winter"
              className="inline-flex items-center gap-2 px-8 py-4 bg-bindu-orange hover:bg-bindu-navy text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md hover:shadow-lg"
            >
              <span>Shop Winter</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-8 py-4 border border-bindu-navy text-bindu-navy hover:bg-bindu-navy hover:text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all"
            >
              <span>Explore All Catalogue</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
