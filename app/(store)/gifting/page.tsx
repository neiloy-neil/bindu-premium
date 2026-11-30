"use client"

import React, { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  Gift,
  Sparkles,
  CreditCard,
  CheckCircle2,
  Package,
  Award,
  ChevronRight,
  Eye,
  ShoppingBag,
  Smartphone,
  Mail,
  RefreshCw,
  Copy,
  Check,
  X
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useCartStore } from "@/store/useCartStore"

// Box Packaging Tier Definitions
const GIFT_BOX_TIERS = [
  {
    id: "royal-navy",
    name: "Royal Navy & Gold Foil Box",
    price: 250,
    badge: "Most Popular",
    description: "Rigid magnetic closure box draped in Bindu Midnight Navy with hot-stamped 24K gold foil crest and bespoke champagne satin ribbon.",
    features: [
      "2.5mm Rigid High-Density Cardboard Box",
      "Gold Hot-Stamped Bindu Royal Crest",
      "Signature Bindu Champagne Satin Ribbon",
      "Embossed Custom Parchment Greeting Card",
      "Monogrammed Protective Silk Tissue Wrap"
    ],
    colorBg: "from-[#071B3B] to-[#0A2540]",
    accentColor: "#D4AF37",
    tagline: "Elegance for Any Occasion"
  },
  {
    id: "midnight-wax",
    name: "Signature Matte Midnight & Wax Seal",
    price: 350,
    badge: "Heritage Edition",
    description: "Soft-touch matte midnight black casing sealed with hand-poured metallic ruby wax stamp and gold flecked envelope.",
    features: [
      "Soft-Touch Anti-Fingerprint Matte Finish",
      "Authentic Hand-Poured Wax Seal with Royal Insignia",
      "Burgundy Grosgrain Textured Ribbon",
      "Calligraphy Handwritten Custom Letter",
      "Scented Oud & Sandalwood Tissue Paper"
    ],
    colorBg: "from-[#111827] to-[#1F2937]",
    accentColor: "#E11D48",
    tagline: "Uncompromising Artisanal Craft"
  },
  {
    id: "leatherette-case",
    name: "Executive Leatherette Keepsake Case",
    price: 600,
    badge: "Ultra Luxury",
    description: "Hand-stitched vegan leather keepsake box with brass hardware lock, plush crushed emerald velvet interior, and bespoke brass plaque.",
    features: [
      "Hand-Stitched Textured Leatherette Outer",
      "Antique Brass Closure Hardware",
      "Crushed Emerald Velvet Padded Interior",
      "Gold-Foil Engraved Keepsake Card",
      "Reusable Wardrobe / Watch & Cufflink Organizer"
    ],
    colorBg: "from-[#064E3B] to-[#022C22]",
    accentColor: "#F59E0B",
    tagline: "An Heirloom That Endures Forever"
  }
]

// Digital Gift Card Themes
const GIFT_CARD_THEMES = [
  {
    id: "midnight-gold",
    name: "Midnight Royal Gold",
    bgClass: "bg-gradient-to-br from-[#071B3B] via-[#0D284D] to-[#1E2428] border-[#D4AF37]/50",
    accent: "#D4AF37",
    textColor: "text-[#F3E5AB]",
    shine: "from-amber-200/20 via-yellow-400/30 to-amber-500/10"
  },
  {
    id: "festive-emerald",
    name: "Festive Emerald & Silk",
    bgClass: "bg-gradient-to-br from-[#022C22] via-[#064E3B] to-[#0F766E] border-emerald-400/40",
    accent: "#34D399",
    textColor: "text-emerald-100",
    shine: "from-emerald-200/20 via-teal-400/30 to-emerald-500/10"
  },
  {
    id: "royal-crimson",
    name: "Imperial Ruby & Crimson",
    bgClass: "bg-gradient-to-br from-[#4C0519] via-[#881337] to-[#9F1239] border-rose-400/40",
    accent: "#FB7185",
    textColor: "text-rose-100",
    shine: "from-rose-200/20 via-pink-400/30 to-rose-500/10"
  },
  {
    id: "obsidian-stealth",
    name: "Obsidian Monochrome Platinum",
    bgClass: "bg-gradient-to-br from-[#09090B] via-[#18181B] to-[#27272A] border-zinc-500/50",
    accent: "#E4E4E7",
    textColor: "text-zinc-100",
    shine: "from-zinc-200/20 via-slate-300/30 to-zinc-400/10"
  }
]

// Curated Gifting Bundles
const CURATED_BUNDLES = [
  {
    id: "bundle-royal-panjabi",
    name: "The Royal Regent Panjabi & Silk Set",
    price: 6450,
    originalPrice: 7200,
    category: "Panjabi + Silk Dupatta + Royal Navy Box",
    image: "/products/panjabi-1.jpg",
    items: [
      "Royal Navy & Gold Foil Box (Complimentary)",
      "Premium Jacquard Weave Hand-Embroidered Panjabi",
      "Pure Mulberry Silk Festive Dupatta / Stole",
      "Handwritten Calligraphy Gift Message"
    ]
  },
  {
    id: "bundle-executive-polo",
    name: "The Executive Supima Polo & Accessories Trio",
    price: 4850,
    originalPrice: 5500,
    category: "2x Supima Polos + Premium Leather Belt",
    image: "/products/polo-1.jpg",
    items: [
      "Signature Matte Midnight Box with Wax Seal",
      "2x Signature Supima Cotton 240 GSM Polos",
      "Full-Grain Reversible Italian Leather Belt",
      "Monogrammed Gift Note Card"
    ]
  },
  {
    id: "bundle-festive-heritage",
    name: "The Heritage Festive Kurta & Keepsake Case",
    price: 7950,
    originalPrice: 9100,
    category: "Festive Embroidered Kurta + Leatherette Case",
    image: "/products/kurta-1.jpg",
    items: [
      "Executive Leatherette Keepsake Organizer Case",
      "Heavy Zari Embroidered Silk-Blend Festive Kurta",
      "Pure Cotton Tailored Pajama Trouser",
      "Antique Brass Seal Gift Scroll"
    ]
  }
]

const OCCASIONS = [
  "Eid Mubarak",
  "Happy Birthday",
  "Wedding & Groom",
  "Happy Anniversary",
  "Congratulations",
  "With Sincere Warmth",
  "Corporate Excellence"
]

export default function LuxuryGiftingPage() {
  const { addItem, openCart } = useCartStore()
  const [activeTab, setActiveTab] = useState<"packaging" | "giftcard" | "balance">("packaging")

  // Physical Packaging States
  const [selectedBox, setSelectedBox] = useState(GIFT_BOX_TIERS[0])
  const [recipientName, setRecipientName] = useState("")
  const [senderName, setSenderName] = useState("")
  const [selectedOccasion, setSelectedOccasion] = useState("Eid Mubarak")
  const [customGiftMessage, setCustomGiftMessage] = useState(
    "May this season bring refined elegance, warmth, and timeless style to your wardrobe."
  )
  const [boxAddedToast, setBoxAddedToast] = useState(false)

  // Digital Gift Card States
  const [selectedAmount, setSelectedAmount] = useState<number>(5000)
  const [customAmountInput, setCustomAmountInput] = useState<string>("")
  const [selectedTheme, setSelectedTheme] = useState(GIFT_CARD_THEMES[0])
  const [gcRecipientName, setGcRecipientName] = useState("")
  const [gcRecipientEmail, setGcRecipientEmail] = useState("")
  const [gcRecipientPhone, setGcRecipientPhone] = useState("")
  const [gcSenderName, setGcSenderName] = useState("")
  const [gcMessage, setGcMessage] = useState("A token of luxury, curated specially for your discerning taste.")
  const [deliveryType, setDeliveryType] = useState<"instant" | "scheduled">("instant")
  const [scheduleDate, setScheduleDate] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedCard, setGeneratedCard] = useState<any>(null)
  const [showUnboxModal, setShowUnboxModal] = useState(false)
  const [isUnboxed, setIsUnboxed] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)

  // Balance Check States
  const [checkCode, setCheckCode] = useState("")
  const [checkLoading, setCheckLoading] = useState(false)
  const [balanceResult, setBalanceResult] = useState<any>(null)
  const [balanceError, setBalanceError] = useState("")

  // Handle Box Add to Cart
  const handleAddPackagingToCart = () => {
    addItem({
      id: `packaging-${selectedBox.id}`,
      variantId: `packaging-${selectedBox.id}`,
      productId: `packaging-${selectedBox.id}`,
      productSlug: "gifting",
      name: `[Luxury Packaging] ${selectedBox.name}`,
      price: selectedBox.price,
      quantity: 1,
      image: "/Bindu-premium-logo-in-White-BG.png",
      color: "Signature",
      size: "Standard Keepsake",
    })
    setBoxAddedToast(true)
    setTimeout(() => setBoxAddedToast(false), 3500)
  }

  // Handle Digital Card Generation
  const handleGenerateGiftCard = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsGenerating(true)

    const finalAmount = customAmountInput ? Number(customAmountInput) : selectedAmount

    try {
      const res = await fetch("/api/gift-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: finalAmount,
          senderName: gcSenderName || "A Well Wisher",
          recipientName: gcRecipientName || "Valued Patron",
          recipientEmail: gcRecipientEmail,
          recipientPhone: gcRecipientPhone,
          message: gcMessage,
          theme: selectedTheme.id,
          deliveryDate: deliveryType === "scheduled" ? scheduleDate : "Instant",
        })
      })

      const data = await res.json()
      if (res.ok && data.giftCard) {
        setGeneratedCard(data.giftCard)
        setShowUnboxModal(true)
        setIsUnboxed(false)
      } else {
        alert(data.error || "Failed to generate gift card")
      }
    } catch (err) {
      alert("Error generating gift card. Please try again.")
    } finally {
      setIsGenerating(false)
    }
  }

  // Handle Balance Check
  const handleCheckBalance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!checkCode.trim()) return
    setCheckLoading(true)
    setBalanceError("")
    setBalanceResult(null)

    try {
      const res = await fetch(`/api/gift-cards?code=${encodeURIComponent(checkCode.trim())}`)
      const data = await res.json()
      if (res.ok) {
        setBalanceResult(data)
      } else {
        setBalanceError(data.error || "Gift card not found or expired")
      }
    } catch (err) {
      setBalanceError("Unable to reach server. Please try again.")
    } finally {
      setCheckLoading(false)
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2000)
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-bindu-navy pb-24">
      {/* Toast Notification */}
      {boxAddedToast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-bindu-navy text-bindu-white px-6 py-3 shadow-2xl border border-amber-400/40 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <Sparkles className="w-5 h-5 text-amber-400 animate-pulse" />
          <span className="text-xs font-bold tracking-widest uppercase">
            {selectedBox.name} Added to Your Bag (+৳{selectedBox.price})
          </span>
          <button onClick={() => openCart()} className="text-[10px] uppercase font-bold text-amber-300 underline ml-2">
            View Bag
          </button>
        </div>
      )}

      {/* Hero Header */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#071B3B] via-[#0A2540] to-[#071B3B] text-bindu-white pt-16 pb-20 px-4 md:px-8 border-b border-amber-400/20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#D4AF37_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
        
        <div className="container mx-auto max-w-5xl text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-amber-400/10 border border-amber-400/30 text-amber-300 text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] mb-6">
            <Gift className="w-3.5 h-3.5 text-amber-400" />
            The Bindu Luxury Gifting Concierge
          </div>

          <h1 className="font-serif text-3xl md:text-5xl lg:text-6xl font-light tracking-tight text-white mb-4">
            The Art of <span className="italic font-normal text-amber-300">Thoughtfulness</span>
          </h1>

          <p className="text-xs md:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed font-light mb-8">
            Whether celebrating an Eid milestone, wedding festivities, or honoring someone of distinction — elevate your gift with handcrafted gold-embossed packaging, personalized calligraphy, or instant digital gift vouchers.
          </p>

          {/* Navigation Pill Tabs */}
          <div className="inline-flex p-1.5 bg-white/10 backdrop-blur-md border border-white/15 gap-2 max-w-xl mx-auto">
            <button
              onClick={() => setActiveTab("packaging")}
              className={`px-5 py-2.5 text-xs font-bold uppercase tracking-widest transition-all ${
                activeTab === "packaging"
                  ? "bg-amber-400 text-bindu-navy shadow-lg"
                  : "text-white/80 hover:text-white"
              }`}
            >
              Bespoke Packaging
            </button>
            <button
              onClick={() => setActiveTab("giftcard")}
              className={`px-5 py-2.5 text-xs font-bold uppercase tracking-widest transition-all ${
                activeTab === "giftcard"
                  ? "bg-amber-400 text-bindu-navy shadow-lg"
                  : "text-white/80 hover:text-white"
              }`}
            >
              Digital E-Gift Cards
            </button>
            <button
              onClick={() => setActiveTab("balance")}
              className={`px-5 py-2.5 text-xs font-bold uppercase tracking-widest transition-all ${
                activeTab === "balance"
                  ? "bg-amber-400 text-bindu-navy shadow-lg"
                  : "text-white/80 hover:text-white"
              }`}
            >
              Check Balance
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="container mx-auto max-w-6xl px-4 md:px-8 py-12 md:py-16">

        {/* TAB 1: BESPOKE PACKAGING & SETS */}
        {activeTab === "packaging" && (
          <div className="space-y-16 animate-in fade-in duration-300">
            {/* Step 1: Select Box Style */}
            <div>
              <div className="flex items-center gap-3 mb-8">
                <span className="w-7 h-7 rounded-full bg-bindu-navy text-white text-xs font-bold flex items-center justify-center">1</span>
                <div>
                  <h2 className="font-serif text-xl md:text-2xl font-semibold text-bindu-navy">Select Your Presentation Box</h2>
                  <p className="text-xs text-bindu-text-muted">Handcrafted keepsake packaging tailored to protect and honor fine garments</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {GIFT_BOX_TIERS.map((box) => {
                  const isSelected = selectedBox.id === box.id
                  return (
                    <div
                      key={box.id}
                      onClick={() => setSelectedBox(box)}
                      className={`relative border-2 p-6 transition-all duration-300 cursor-pointer flex flex-col justify-between rounded-lg ${
                        isSelected
                          ? "border-amber-500 bg-white shadow-[0_15px_30px_rgba(212,175,55,0.15)] ring-1 ring-amber-500"
                          : "border-bindu-border-grey/70 bg-white/70 hover:border-bindu-navy/40"
                      }`}
                    >
                      {/* Top Badge */}
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 bg-amber-400/20 text-amber-900 border border-amber-400/30 rounded">
                          {box.badge}
                        </span>
                        <span className="text-lg font-bold text-bindu-navy">
                          ৳{box.price}
                        </span>
                      </div>

                      {/* Box Visual Preview */}
                      <div className={`w-full h-36 bg-gradient-to-br ${box.colorBg} relative mb-5 flex items-center justify-center overflow-hidden border border-white/10 shadow-inner group rounded`}>
                        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#FFF_1px,transparent_1px)] [background-size:12px_12px]" />
                        
                        {/* Animated ribbon overlay */}
                        <div className="absolute w-6 h-full bg-gradient-to-r from-amber-300 via-amber-100 to-amber-300 opacity-80 shadow-md transform -skew-x-12" />
                        <div className="absolute h-6 w-full bg-gradient-to-b from-amber-300 via-amber-100 to-amber-300 opacity-80 shadow-md" />
                        
                        {/* Center seal badge */}
                        <div className="relative z-10 w-12 h-12 rounded-full bg-amber-400 border-2 border-white/50 flex items-center justify-center shadow-lg">
                          <Gift className="w-5 h-5 text-bindu-navy" />
                        </div>

                        {isSelected && (
                          <div className="absolute top-2 right-2 bg-amber-400 text-bindu-navy p-1 rounded-full shadow">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      {/* Info & Features */}
                      <div className="space-y-3">
                        <h3 className="font-serif text-base font-bold text-bindu-navy">{box.name}</h3>
                        <p className="text-[11px] text-bindu-text-muted leading-relaxed min-h-[48px]">
                          {box.description}
                        </p>

                        <div className="pt-3 border-t border-bindu-border-grey/50 space-y-1.5">
                          {box.features.map((feat, i) => (
                            <div key={i} className="flex items-center gap-2 text-[10px] text-slate-700">
                              <CheckCircle2 className="w-3 h-3 text-amber-600 shrink-0" />
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Select Button */}
                      <button
                        className={`w-full mt-6 py-2.5 text-xs font-bold uppercase tracking-widest transition-all rounded ${
                          isSelected
                            ? "bg-bindu-navy text-white shadow"
                            : "bg-bindu-light-grey text-bindu-navy hover:bg-bindu-navy hover:text-white"
                        }`}
                      >
                        {isSelected ? "Selected Box" : "Choose Box (+৳" + box.price + ")"}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Step 2: Interactive Calligraphy Note & Message Generator */}
            <div className="bg-white border border-bindu-border-grey p-6 md:p-10 shadow-sm rounded-lg">
              <div className="flex items-center gap-3 mb-8">
                <span className="w-7 h-7 rounded-full bg-bindu-navy text-white text-xs font-bold flex items-center justify-center">2</span>
                <div>
                  <h2 className="font-serif text-xl md:text-2xl font-semibold text-bindu-navy">Personalized Calligraphy Greeting Card</h2>
                  <p className="text-xs text-bindu-text-muted">Each card is printed on heavy textured cotton stock with custom gold foil border</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {/* Form Controls */}
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Recipient Name</label>
                      <Input
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="e.g. Tanvir Ahmed"
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Sender Name</label>
                      <Input
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="e.g. With Love, Arman"
                        className="text-xs"
                      />
                    </div>
                  </div>

                  {/* Occasion Selector */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Occasion / Milestone</label>
                    <div className="flex flex-wrap gap-2">
                      {OCCASIONS.map((occ) => (
                        <button
                          key={occ}
                          type="button"
                          onClick={() => setSelectedOccasion(occ)}
                          className={`px-3 py-1.5 text-xs transition-all border rounded ${
                            selectedOccasion === occ
                              ? "bg-bindu-navy text-white border-bindu-navy font-semibold"
                              : "bg-bindu-light-grey text-slate-700 border-transparent hover:border-bindu-navy/30"
                          }`}
                        >
                          {occ}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Message Input */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Custom Message (Max 240 chars)</label>
                      <span className="text-[10px] text-slate-400">{customGiftMessage.length}/240</span>
                    </div>
                    <Textarea
                      rows={4}
                      maxLength={240}
                      value={customGiftMessage}
                      onChange={(e) => setCustomGiftMessage(e.target.value)}
                      placeholder="Write your heart-felt words here..."
                      className="text-xs resize-none"
                    />
                  </div>

                  {/* Action CTA */}
                  <div className="pt-4 flex flex-col sm:flex-row gap-3">
                    <Button
                      onClick={handleAddPackagingToCart}
                      className="bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest py-6 px-8 flex-1"
                    >
                      <ShoppingBag className="w-4 h-4 mr-2" />
                      Add Packaging to Bag (+৳{selectedBox.price})
                    </Button>
                    <Link href="/shop" className="sm:w-auto">
                      <Button variant="outline" className="w-full text-xs font-bold uppercase tracking-widest py-6 border-bindu-navy text-bindu-navy">
                        Browse Outfits to Fill Box
                      </Button>
                    </Link>
                  </div>
                </div>

                {/* Live Card Preview (Calligraphy on Parchment) */}
                <div className="flex flex-col items-center justify-center">
                  <div className="w-full max-w-md bg-[#FBF7EE] border-2 border-amber-400/50 p-8 shadow-xl relative overflow-hidden rounded-lg">
                    {/* Corner Ornaments */}
                    <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-600/60" />
                    <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-600/60" />
                    <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-600/60" />
                    <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-600/60" />

                    {/* Card Header */}
                    <div className="text-center border-b border-amber-900/10 pb-4 mb-4">
                      <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-amber-800">
                        BINDU PREMIUM • DHAKA
                      </span>
                      <h4 className="font-serif text-lg font-bold text-amber-950 mt-1 italic">
                        {selectedOccasion}
                      </h4>
                    </div>

                    {/* Card Body */}
                    <div className="space-y-4 text-center py-2">
                      <p className="text-xs font-semibold text-slate-800">
                        Dear {recipientName || "[Recipient Name]"},
                      </p>
                      <p className="font-serif italic text-sm text-slate-700 leading-relaxed px-4">
                        &ldquo;{customGiftMessage || "Your bespoke message will appear here..."}&rdquo;
                      </p>
                      <p className="text-xs font-serif italic text-amber-900 font-medium">
                        — {senderName || "[Sender Name]"}
                      </p>
                    </div>

                    {/* Wax Seal Badge */}
                    <div className="mt-6 pt-4 border-t border-amber-900/10 flex items-center justify-between text-[9px] text-amber-800/80 uppercase tracking-widest font-mono">
                      <span>Ref: BIN-GIFT-PREVIEW</span>
                      <span className="font-bold flex items-center gap-1 text-amber-900">
                        <Award className="w-3.5 h-3.5 text-amber-600" />
                        Handcrafted Presentation
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-3 uppercase tracking-widest font-medium">
                    ✦ Live Preview: Gold-foiled calligraphy card included inside box
                  </span>
                </div>
              </div>
            </div>

            {/* Curated Pre-Packaged Gift Sets */}
            <div>
              <div className="text-center max-w-xl mx-auto mb-10">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600 bg-amber-400/10 px-3 py-1 rounded">
                  Ready-to-Ship Sets
                </span>
                <h2 className="font-serif text-2xl md:text-3xl font-light text-bindu-navy mt-3">
                  Curated Luxury Gift Sets
                </h2>
                <p className="text-xs text-bindu-text-muted mt-2">
                  Harmoniously matched ensembles complete with complimentary signature presentation packaging
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {CURATED_BUNDLES.map((bundle) => (
                  <div key={bundle.id} className="bg-white border border-bindu-border-grey overflow-hidden group flex flex-col justify-between rounded-lg shadow-sm">
                    <div>
                      <div className="h-64 bg-slate-100 relative overflow-hidden flex items-center justify-center">
                        <Image
                          src={bundle.image}
                          alt={bundle.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute top-3 left-3 bg-bindu-navy text-white text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded">
                          Complete Gift Box Set
                        </div>
                      </div>

                      <div className="p-6">
                        <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest">
                          {bundle.category}
                        </span>
                        <h3 className="font-serif text-lg font-bold text-bindu-navy mt-1">
                          {bundle.name}
                        </h3>

                        <div className="flex items-center gap-3 mt-2 mb-4">
                          <span className="text-lg font-bold text-bindu-navy">৳{bundle.price.toLocaleString()}</span>
                          <span className="text-xs text-slate-400 line-through">৳{bundle.originalPrice.toLocaleString()}</span>
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                            Save ৳{(bundle.originalPrice - bundle.price).toLocaleString()}
                          </span>
                        </div>

                        <div className="space-y-1.5 border-t border-bindu-border-grey/50 pt-3">
                          {bundle.items.map((item, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-[11px] text-slate-600">
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="p-6 pt-0">
                      <Button
                        onClick={() => {
                          addItem({
                            id: bundle.id,
                            variantId: bundle.id,
                            productId: bundle.id,
                            productSlug: "gifting",
                            name: bundle.name,
                            price: bundle.price,
                            quantity: 1,
                            image: bundle.image,
                            color: "Curated Set",
                            size: "L / 42 (Standard)",
                          })
                          setBoxAddedToast(true)
                          setTimeout(() => setBoxAddedToast(false), 3500)
                        }}
                        className="w-full bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest py-5"
                      >
                        Add Curated Set to Bag
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DIGITAL E-GIFT CARDS */}
        {activeTab === "giftcard" && (
          <div className="space-y-12 animate-in fade-in duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              
              {/* Left Column: Live Card Holographic Preview */}
              <div className="lg:col-span-5 space-y-6">
                <div className="sticky top-28">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600 mb-2 block">
                    Interactive Card Preview
                  </span>

                  {/* Virtual Luxury Card */}
                  <div
                    className={`relative w-full aspect-[1.6/1] rounded-2xl p-6 md:p-8 shadow-2xl border flex flex-col justify-between overflow-hidden transition-all duration-500 ${selectedTheme.bgClass}`}
                  >
                    {/* Holographic Shine Gradient */}
                    <div className={`absolute inset-0 bg-gradient-to-tr ${selectedTheme.shine} pointer-events-none opacity-40`} />
                    <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />

                    {/* Top Row: Brand & Chip */}
                    <div className="flex items-center justify-between relative z-10">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center">
                          <Gift className="w-4 h-4 text-amber-300" />
                        </div>
                        <div>
                          <span className="text-xs font-bold tracking-[0.25em] text-white uppercase block">
                            BINDU
                          </span>
                          <span className="text-[8px] tracking-[0.3em] text-amber-300 uppercase block font-mono">
                            VIP PASS
                          </span>
                        </div>
                      </div>

                      <div className="w-10 h-8 rounded bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-300 opacity-90 shadow-sm border border-amber-100 flex items-center justify-center">
                        <div className="w-6 h-4 border-t border-b border-black/20" />
                      </div>
                    </div>

                    {/* Center: Amount */}
                    <div className="relative z-10 py-2">
                      <span className="text-[9px] uppercase tracking-widest text-white/60 block font-mono">
                        GIFT VOUCHER VALUE
                      </span>
                      <div className="font-serif text-3xl md:text-4xl font-bold tracking-tight text-white flex items-baseline gap-1">
                        <span className="text-amber-300 text-2xl font-sans">৳</span>
                        {customAmountInput ? Number(customAmountInput).toLocaleString() : selectedAmount.toLocaleString()}
                      </div>
                    </div>

                    {/* Bottom Row: Recipient & Voucher Info */}
                    <div className="relative z-10 flex items-end justify-between border-t border-white/15 pt-3">
                      <div>
                        <span className="text-[8px] uppercase tracking-wider text-white/60 block font-mono">RECIPIENT</span>
                        <span className="text-xs font-semibold text-white tracking-wide">
                          {gcRecipientName || "Valued Patron"}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[8px] uppercase tracking-wider text-white/60 block font-mono">EXPIRY</span>
                        <span className="text-xs font-mono text-amber-200">12 Months</span>
                      </div>
                    </div>
                  </div>

                  {/* Simulator Trigger */}
                  <div className="mt-4 text-center">
                    <button
                      type="button"
                      onClick={() => setShowUnboxModal(true)}
                      className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-600 hover:text-amber-700 bg-amber-400/10 px-4 py-2 border border-amber-400/30 transition-all rounded"
                    >
                      <Eye className="w-4 h-4" />
                      Test Recipient Unboxing Animation
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Card Configuration Form */}
              <div className="lg:col-span-7 bg-white border border-bindu-border-grey p-6 md:p-8 shadow-sm rounded-lg">
                <form onSubmit={handleGenerateGiftCard} className="space-y-6">
                  
                  {/* Step 1: Denomination */}
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block mb-2">
                      1. Select Voucher Value (BDT)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3">
                      {[2000, 5000, 10000, 15000].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            setSelectedAmount(amt)
                            setCustomAmountInput("")
                          }}
                          className={`py-3 text-center border rounded transition-all ${
                            selectedAmount === amt && !customAmountInput
                              ? "bg-bindu-navy text-white border-bindu-navy font-bold shadow"
                              : "bg-bindu-light-grey text-slate-800 border-transparent hover:border-bindu-navy/30"
                          }`}
                        >
                          <span className="text-xs block">৳{amt.toLocaleString()}</span>
                        </button>
                      ))}
                    </div>
                    
                    <div className="relative">
                      <Input
                        type="number"
                        min="500"
                        max="100000"
                        value={customAmountInput}
                        onChange={(e) => setCustomAmountInput(e.target.value)}
                        placeholder="Or enter custom amount (Min ৳500)..."
                        className="text-xs pl-8"
                      />
                      <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-bold">৳</span>
                    </div>
                  </div>

                  {/* Step 2: Theme Selector */}
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block mb-2">
                      2. Choose Card Design Theme
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {GIFT_CARD_THEMES.map((theme) => (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setSelectedTheme(theme)}
                          className={`p-3 text-left border rounded-lg transition-all ${
                            selectedTheme.id === theme.id
                              ? "border-amber-500 bg-amber-50/50 ring-1 ring-amber-500"
                              : "border-bindu-border-grey hover:border-bindu-navy/30"
                          }`}
                        >
                          <div className={`w-full h-8 rounded mb-2 ${theme.bgClass}`} />
                          <span className="text-[10px] font-bold text-slate-800 line-clamp-1">{theme.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Step 3: Recipient & Sender Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Recipient Full Name *</label>
                      <Input
                        required
                        value={gcRecipientName}
                        onChange={(e) => setGcRecipientName(e.target.value)}
                        placeholder="e.g. Navid Chowdhury"
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Your Name (Sender) *</label>
                      <Input
                        required
                        value={gcSenderName}
                        onChange={(e) => setGcSenderName(e.target.value)}
                        placeholder="e.g. Farhan & Family"
                        className="text-xs"
                      />
                    </div>
                  </div>

                  {/* Step 4: Delivery Channels */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                        Recipient SMS Mobile (BD)
                      </label>
                      <Input
                        type="tel"
                        value={gcRecipientPhone}
                        onChange={(e) => setGcRecipientPhone(e.target.value)}
                        placeholder="017XXXXXXXX / +880..."
                        className="text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-blue-600" />
                        Recipient Email Address
                      </label>
                      <Input
                        type="email"
                        value={gcRecipientEmail}
                        onChange={(e) => setGcRecipientEmail(e.target.value)}
                        placeholder="recipient@example.com"
                        className="text-xs"
                      />
                    </div>
                  </div>

                  {/* Step 5: Personal Greeting */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Personal Greeting Note</label>
                    <Textarea
                      rows={3}
                      value={gcMessage}
                      onChange={(e) => setGcMessage(e.target.value)}
                      placeholder="Enter warm message to accompany this card..."
                      className="text-xs resize-none"
                    />
                  </div>

                  {/* Step 6: Instant vs Scheduled */}
                  <div className="p-4 bg-bindu-light-grey border border-bindu-border-grey space-y-3 rounded-lg">
                    <div className="flex items-center gap-6">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="deliveryType"
                          checked={deliveryType === "instant"}
                          onChange={() => setDeliveryType("instant")}
                          className="accent-bindu-navy"
                        />
                        <span className="text-xs font-bold text-bindu-navy">Send Instantly</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="deliveryType"
                          checked={deliveryType === "scheduled"}
                          onChange={() => setDeliveryType("scheduled")}
                          className="accent-bindu-navy"
                        />
                        <span className="text-xs font-bold text-bindu-navy">Schedule for Eid / Birthday</span>
                      </label>
                    </div>

                    {deliveryType === "scheduled" && (
                      <div className="pt-2">
                        <Input
                          type="date"
                          value={scheduleDate}
                          onChange={(e) => setScheduleDate(e.target.value)}
                          className="text-xs bg-white"
                        />
                      </div>
                    )}
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={isGenerating}
                    className="w-full bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest py-6"
                  >
                    {isGenerating ? (
                      <span className="flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Generating Digital Card...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        Issue & Send Digital Card (৳{customAmountInput ? Number(customAmountInput).toLocaleString() : selectedAmount.toLocaleString()})
                      </span>
                    )}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CHECK BALANCE */}
        {activeTab === "balance" && (
          <div className="max-w-xl mx-auto space-y-8 animate-in fade-in duration-300">
            <div className="bg-white border border-bindu-border-grey p-8 shadow-sm text-center rounded-lg">
              <div className="w-12 h-12 bg-amber-400/10 border border-amber-400/30 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-600">
                <CreditCard className="w-6 h-6" />
              </div>

              <h2 className="font-serif text-2xl font-bold text-bindu-navy mb-2">Check Gift Card Balance</h2>
              <p className="text-xs text-bindu-text-muted mb-6">
                Enter your 16-character alphanumeric voucher code to inspect remaining balance and validity.
              </p>

              <form onSubmit={handleCheckBalance} className="space-y-4">
                <div className="relative">
                  <Input
                    value={checkCode}
                    onChange={(e) => setCheckCode(e.target.value)}
                    placeholder="e.g. BINDU-GIFT-EID2026-VIP"
                    className="text-sm uppercase tracking-widest text-center font-mono py-6"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={checkLoading}
                  className="w-full bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest py-6"
                >
                  {checkLoading ? "Validating..." : "Inspect Card Balance"}
                </Button>
              </form>

              {/* Error Output */}
              {balanceError && (
                <div className="mt-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded">
                  {balanceError}
                </div>
              )}

              {/* Success Result */}
              {balanceResult && (
                <div className="mt-6 p-6 bg-amber-50/50 border border-amber-300 text-left space-y-3 rounded-lg">
                  <div className="flex items-center justify-between border-b border-amber-200 pb-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-800">Gift Card Valid</span>
                    <span className="text-xs font-mono font-bold text-bindu-navy">{balanceResult.code}</span>
                  </div>

                  <div className="flex justify-between items-baseline py-2">
                    <span className="text-xs text-slate-600">Current Available Balance:</span>
                    <span className="font-serif text-2xl font-bold text-bindu-navy">৳{balanceResult.balance.toLocaleString()}</span>
                  </div>

                  <div className="text-[11px] text-slate-600 space-y-1 pt-2 border-t border-amber-200">
                    <div><strong>Recipient:</strong> {balanceResult.recipientName}</div>
                    <div><strong>Issued By:</strong> {balanceResult.senderName}</div>
                    <div><strong>Valid Through:</strong> {balanceResult.expiryDate}</div>
                    {balanceResult.message && (
                      <div className="italic text-slate-700 mt-2 bg-white/70 p-2.5 border border-amber-200/60 text-xs rounded">
                        &ldquo;{balanceResult.message}&rdquo;
                      </div>
                    )}
                  </div>

                  <div className="pt-3">
                    <Link href="/shop">
                      <Button className="w-full bg-bindu-navy text-white text-xs font-bold uppercase tracking-widest">
                        Redeem at Checkout Now
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              {/* Quick demo codes hint */}
              <div className="mt-8 pt-6 border-t border-bindu-border-grey/60 text-[10px] text-slate-400">
                <span className="block font-bold uppercase tracking-widest mb-1 text-slate-500">Demo Codes for Testing:</span>
                <code className="text-amber-700 font-mono">BINDU-GIFT-EID2026-VIP</code> (৳5,000) • <code className="text-amber-700 font-mono">BINDU-WELCOME-2000</code> (৳2,000)
              </div>
            </div>
          </div>
        )}

      </div>

      {/* RECIPIENT UNBOXING MODAL SIMULATOR */}
      {showUnboxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-[#FAF9F6] w-full max-w-lg border border-amber-400/40 p-6 md:p-8 relative shadow-2xl overflow-hidden rounded-xl animate-in zoom-in-95 duration-200">
            {/* Close Icon */}
            <button
              onClick={() => setShowUnboxModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-bindu-navy text-sm font-bold p-2"
            >
              <X className="w-5 h-5" />
            </button>

            {!isUnboxed ? (
              // State 1: Wrapped Gift Box with Ribbon to Pull
              <div className="text-center py-8 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-400/10 text-amber-800 text-[10px] font-bold uppercase tracking-widest rounded">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Recipient Unboxing Experience
                </div>

                <h3 className="font-serif text-2xl font-bold text-bindu-navy">
                  You Received a Gift from {gcSenderName || "Someone Special"}
                </h3>

                <div className="w-48 h-48 mx-auto bg-gradient-to-br from-[#071B3B] to-[#0A2540] relative rounded-xl shadow-2xl flex items-center justify-center cursor-pointer group hover:scale-105 transition-all">
                  {/* Ribbon Cross */}
                  <div className="absolute w-8 h-full bg-gradient-to-r from-amber-300 via-amber-100 to-amber-300 shadow-lg" />
                  <div className="absolute h-8 w-full bg-gradient-to-b from-amber-300 via-amber-100 to-amber-300 shadow-lg" />
                  
                  {/* Wax Stamp Seal */}
                  <div className="relative z-10 w-16 h-16 rounded-full bg-amber-400 border-4 border-amber-100 flex items-center justify-center shadow-xl group-hover:rotate-12 transition-transform">
                    <Gift className="w-8 h-8 text-bindu-navy" />
                  </div>
                </div>

                <p className="text-xs text-slate-600">
                  Tap the seal below to break the wax and unwrap your bespoke gift card.
                </p>

                <Button
                  onClick={() => setIsUnboxed(true)}
                  className="bg-amber-400 hover:bg-amber-500 text-bindu-navy text-xs font-bold uppercase tracking-widest py-6 px-8 shadow-lg"
                >
                  Pull Ribbon & Unwrap Gift
                </Button>
              </div>
            ) : (
              // State 2: Unboxed Voucher Revealed
              <div className="text-center py-4 space-y-5 animate-in fade-in duration-300">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-widest rounded">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Gift Voucher Unlocked
                </div>

                <h3 className="font-serif text-2xl font-bold text-bindu-navy">
                  Greetings, {gcRecipientName || "Valued Patron"}!
                </h3>

                {/* Revealed Card */}
                <div className="p-6 bg-gradient-to-br from-[#071B3B] via-[#0D284D] to-[#1E2428] text-white rounded-xl shadow-xl text-left relative overflow-hidden">
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-[10px] font-mono tracking-widest text-amber-300 uppercase">BINDU DIGITAL PASS</span>
                    <span className="text-xl font-bold text-amber-300">৳{customAmountInput ? Number(customAmountInput).toLocaleString() : selectedAmount.toLocaleString()}</span>
                  </div>

                  <div className="my-4 bg-white/10 p-3 rounded text-center border border-white/20">
                    <span className="text-[9px] uppercase tracking-wider text-white/60 block mb-1">Your 16-Digit Checkout Code</span>
                    <div className="font-mono text-sm md:text-base font-bold text-amber-200 tracking-widest flex items-center justify-center gap-2">
                      {generatedCard ? generatedCard.code : "BINDU-GIFT-EID2026-VIP"}
                      <button
                        type="button"
                        onClick={() => handleCopy(generatedCard ? generatedCard.code : "BINDU-GIFT-EID2026-VIP")}
                        className="p-1 hover:text-white"
                      >
                        {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <p className="text-xs italic text-slate-200 text-center font-serif">
                    &ldquo;{gcMessage || "A gift of refined taste."}&rdquo;
                  </p>
                </div>

                <div className="flex gap-3">
                  <Link href="/shop" className="flex-1">
                    <Button className="w-full bg-bindu-navy text-white text-xs font-bold uppercase tracking-widest py-6">
                      Shop Collection Now
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    onClick={() => setIsUnboxed(false)}
                    className="text-xs font-bold uppercase tracking-widest py-6"
                  >
                    Rewrap
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
