"use client"

import { useState } from "react"
import { ShieldCheck, Sparkles, Wind, Droplets, CheckCircle2, ChevronDown, Info } from "lucide-react"

interface FabricInspectorProps {
  productName: string
  categoryName?: string
  description?: string
}

export default function FabricInspector({
  productName,
  categoryName = "Apparel",
  description = "",
}: FabricInspectorProps) {
  const [activeTab, setActiveTab] = useState<"SPECS" | "WEAVE" | "CARE">("SPECS")

  // Determine fabric specs based on category & name
  const isPanjabi = productName.toLowerCase().includes("panjabi") || categoryName.toLowerCase().includes("panjabi")
  const isPolo = productName.toLowerCase().includes("polo") || categoryName.toLowerCase().includes("polo")
  const isTee = productName.toLowerCase().includes("tee") || productName.toLowerCase().includes("t-shirt") || categoryName.toLowerCase().includes("t-shirt")
  const isBottom = productName.toLowerCase().includes("pant") || productName.toLowerCase().includes("trouser") || productName.toLowerCase().includes("chino") || productName.toLowerCase().includes("cargo")

  const gsmValue = isTee ? 280 : isPolo ? 220 : isPanjabi ? 180 : isBottom ? 320 : 240
  const gsmCategory = isTee
    ? "280 GSM Heavyweight Boxy Structure"
    : isPolo
    ? "220 GSM Double-Mercerized Pique"
    : isPanjabi
    ? "180 GSM Royal Jacquard Combed Weave"
    : isBottom
    ? "320 GSM Cotton Twill & Flex Blend"
    : "240 GSM Premium Organic Cotton"

  const fabricComposition = isPanjabi
    ? "100% Long-Staple Combed Jacquard Cotton"
    : isPolo
    ? "100% Double-Mercerized Egyptian Cotton"
    : isTee
    ? "100% Supima Compact Heavy Cotton"
    : isBottom
    ? "98% Combed Cotton / 2% Spandex Flex"
    : "100% Export-Grade Combed Cotton"

  const breathability = isPanjabi ? 9.8 : isPolo ? 9.2 : isTee ? 8.9 : 8.6
  const drapeScore = isPanjabi ? 9.7 : isPolo ? 9.5 : isTee ? 9.3 : 9.1
  const durability = 9.8

  return (
    <div className="bg-bindu-white border border-bindu-border-grey rounded-2xl p-6 shadow-xs mt-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-5 border-b border-bindu-border-grey">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-bindu-navy text-bindu-white flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-bindu-orange" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-base text-bindu-navy uppercase tracking-tight">
              Fabric &amp; Craftsmanship Inspector
            </h3>
            <p className="text-[11px] text-bindu-text-muted uppercase tracking-widest">
              Export-Grade Technical Specifications
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-bindu-light-grey p-1 rounded-lg border border-bindu-border-grey self-stretch sm:self-auto">
          {(["SPECS", "WEAVE", "CARE"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`flex-1 sm:flex-initial text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded transition-all ${
                activeTab === tab
                  ? "bg-bindu-navy text-bindu-white shadow-xs"
                  : "text-bindu-text-muted hover:text-bindu-navy"
              }`}
            >
              {tab === "SPECS" ? "Technical Specs" : tab === "WEAVE" ? "Weave & Feel" : "Wash Care"}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: TECHNICAL SPECS */}
      {activeTab === "SPECS" && (
        <div className="pt-5 space-y-6">
          {/* GSM Weight Meter */}
          <div>
            <div className="flex justify-between items-end mb-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-orange block">
                  Weight Density
                </span>
                <p className="text-sm font-bold text-bindu-navy">{gsmCategory}</p>
              </div>
              <span className="font-mono text-xl font-black text-bindu-navy">{gsmValue} <span className="text-xs font-normal text-bindu-text-muted">GSM</span></span>
            </div>

            {/* Gauge Visual Bar */}
            <div className="relative h-2.5 bg-bindu-light-grey rounded-full overflow-hidden border border-bindu-border-grey">
              <div
                className="h-full bg-linear-to-r from-bindu-navy via-bindu-orange to-amber-500 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${Math.min(100, Math.max(20, (gsmValue / 350) * 100))}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] text-bindu-text-muted mt-1.5 font-mono">
              <span>Light (160)</span>
              <span>Mid-Weight (220)</span>
              <span>Heavy Structure (280+)</span>
            </div>
          </div>

          {/* Key Metric Indicators */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-bindu-light-grey/80 border border-bindu-border-grey rounded-xl text-center">
              <Wind className="w-4 h-4 mx-auto text-sky-600 mb-1" />
              <span className="text-[10px] uppercase font-bold text-bindu-text-muted block">Breathability</span>
              <span className="font-mono text-sm font-bold text-bindu-navy">{breathability} / 10</span>
            </div>
            <div className="p-3 bg-bindu-light-grey/80 border border-bindu-border-grey rounded-xl text-center">
              <Droplets className="w-4 h-4 mx-auto text-emerald-600 mb-1" />
              <span className="text-[10px] uppercase font-bold text-bindu-text-muted block">Drape Quality</span>
              <span className="font-mono text-sm font-bold text-bindu-navy">{drapeScore} / 10</span>
            </div>
            <div className="p-3 bg-bindu-light-grey/80 border border-bindu-border-grey rounded-xl text-center">
              <ShieldCheck className="w-4 h-4 mx-auto text-amber-600 mb-1" />
              <span className="text-[10px] uppercase font-bold text-bindu-text-muted block">Durability</span>
              <span className="font-mono text-sm font-bold text-bindu-navy">{durability} / 10</span>
            </div>
          </div>

          {/* Verified Fabric Guarantee Badges */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-bindu-navy">
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-full font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Zero Shrinkage (Pre-Shrunk)
            </span>
            <span className="inline-flex items-center gap-1.5 bg-sky-50 border border-sky-200 text-sky-800 px-2.5 py-1 rounded-full font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" /> Bio-Washed Luster
            </span>
            <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-1 rounded-full font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" /> Colorfast Reactive Dye
            </span>
          </div>
        </div>
      )}

      {/* Tab 2: WEAVE & FEEL */}
      {activeTab === "WEAVE" && (
        <div className="pt-5 space-y-4 text-xs">
          <div className="p-4 bg-bindu-light-grey rounded-xl border border-bindu-border-grey space-y-2">
            <p className="font-bold text-bindu-navy uppercase tracking-wider text-[11px]">
              Composition &amp; Origin
            </p>
            <p className="text-bindu-text-muted leading-relaxed">
              {fabricComposition}. Knitted with tightly wound compact yarns that minimize lint, pill formation, and deformation over repeated wears.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 border border-bindu-border-grey rounded-xl">
              <span className="text-[10px] uppercase font-bold text-bindu-text-muted block mb-1">Hand-Feel</span>
              <p className="font-medium text-bindu-navy">Ultra-Smooth &amp; Crisp Touch</p>
            </div>
            <div className="p-3 border border-bindu-border-grey rounded-xl">
              <span className="text-[10px] uppercase font-bold text-bindu-text-muted block mb-1">Collar Construction</span>
              <p className="font-medium text-bindu-navy">Reinforced Anti-Roll Structure</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: WASH & CARE */}
      {activeTab === "CARE" && (
        <div className="pt-5 space-y-3 text-xs text-bindu-text-muted">
          <ul className="space-y-2">
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-bindu-orange mt-1.5 shrink-0"></span>
              <span><strong>Machine Wash Cold (30°C)</strong> inside out with similar dark or vibrant colors.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-bindu-orange mt-1.5 shrink-0"></span>
              <span><strong>Do Not Bleach</strong> or use harsh industrial stain removers.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-bindu-orange mt-1.5 shrink-0"></span>
              <span><strong>Hang Dry in Shade</strong> to preserve fabric luster and elasticity.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-bindu-orange mt-1.5 shrink-0"></span>
              <span><strong>Medium Warm Iron</strong> on reverse side when damp.</span>
            </li>
          </ul>
        </div>
      )}
    </div>
  )
}
