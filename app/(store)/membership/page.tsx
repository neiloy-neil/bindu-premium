"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Sparkles, Crown, ShieldCheck, Check, ArrowRight, Zap, Gift, Truck, Clock, Calculator } from "lucide-react"
import { Button } from "@/components/premium/Button"

export default function MembershipPage() {
  const [calculatorSpend, setCalculatorSpend] = useState<number>(10000)

  // Calculate potential rewards
  const pointsEarned = Math.floor(calculatorSpend / 10) * (calculatorSpend >= 15000 ? 2.0 : calculatorSpend >= 6000 ? 1.5 : 1.0)
  const cashDiscount = Math.round(pointsEarned * 0.1)
  const vipDiscountPct = calculatorSpend >= 15000 ? 10 : calculatorSpend >= 6000 ? 5 : 0
  const totalAnnualSavings = cashDiscount + Math.round(calculatorSpend * (vipDiscountPct / 100))

  const TIERS = [
    {
      name: "Arc Member",
      threshold: "৳0+",
      sub: "Free on Registration",
      bg: "bg-bindu-white border-bindu-border-grey",
      badge: "bg-bindu-light-grey text-bindu-navy",
      badgeText: "Entry Level",
      features: [
        "1.0x Points Multiplier (1 pt per ৳10)",
        "Redeem points 100 pts = ৳10 off",
        "Birthday Gift Voucher (৳200)",
        "Standard Drop Notification",
        "Saved Addresses & Faster Checkout",
      ],
      cta: "Join For Free",
      href: "/login",
      featured: false,
    },
    {
      name: "Silver Arc",
      threshold: "৳6,000+",
      sub: "Lifetime Qualified Spend",
      bg: "bg-gradient-to-b from-[#2C3539] to-[#1E2428] text-white border-gray-500",
      badge: "bg-gradient-to-r from-gray-200 to-gray-400 text-black font-bold",
      badgeText: "Most Popular",
      features: [
        "1.5x Points Multiplier (1.5 pts per ৳10)",
        "5% Automatic Sitewide VIP Discount",
        "2-Hour Early Access to New Drops",
        "Birthday Gift Voucher (৳500)",
        "Priority Customer Support Response",
        "Exclusive Seasonal Previews",
      ],
      cta: "Qualify at ৳6,000",
      href: "/shop",
      featured: true,
    },
    {
      name: "Gold Flagship",
      threshold: "৳15,000+",
      sub: "Lifetime Qualified Spend",
      bg: "bg-gradient-to-b from-[#4A3206] to-[#2B1D04] text-white border-amber-500",
      badge: "bg-gradient-to-r from-[#FFE082] to-[#FFB300] text-black font-bold",
      badgeText: "Ultimate Luxury",
      features: [
        "2.0x Points Multiplier (2 pts per ৳10)",
        "10% Automatic Sitewide VIP Discount",
        "Free Standard Delivery on All Orders",
        "6-Hour Priority Drop Access",
        "Birthday Gift Voucher (৳1,000)",
        "Dedicated VIP Concierge via WhatsApp",
        "Private Capsule Invitations",
      ],
      cta: "Explore Collections",
      href: "/shop",
      featured: false,
    },
  ]

  return (
    <div className="bg-bindu-white min-h-screen animate-in fade-in duration-500">
      {/* ── HERO BANNER ────────────────────────────────────────────────────── */}
      <section className="relative w-full min-h-[550px] flex items-center bg-bindu-navy text-bindu-white overflow-hidden py-20 md:py-28">
        <div className="absolute inset-0 z-0">
          <Image
            src="https://images.unsplash.com/photo-1594938298598-70f701633594?q=80&w=2960&auto=format&fit=crop"
            alt="Bindu Premium Club"
            fill
            className="object-cover opacity-25 mix-blend-overlay"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy via-bindu-navy/80 to-transparent" />
        </div>

        <div className="container mx-auto px-4 md:px-8 relative z-10 text-center max-w-4xl space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur border border-white/20 text-[10px] font-bold uppercase tracking-widest text-bindu-orange">
            <Crown className="w-3.5 h-3.5" /> Bindu Arc VIP Club
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-heading font-bold uppercase tracking-tight leading-none">
            Rewarding Excellence.
          </h1>
          <p className="text-sm md:text-lg text-bindu-border-grey max-w-2xl mx-auto leading-relaxed">
            Elevate your wardrobe with authentic privileges. Earn up to 2x points on every purchase, unlock permanent VIP discounts, and gain early access to limited edition drops.
          </p>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/login">
              <Button variant="default" className="w-full sm:w-auto text-xs px-10 h-14 uppercase tracking-widest shadow-lg">
                Join The Club (Free)
              </Button>
            </Link>
            <Link href="/account">
              <Button
                variant="outline"
                className="w-full sm:w-auto text-xs px-10 h-14 uppercase tracking-widest text-white border-white hover:bg-white hover:text-bindu-navy"
              >
                View My VIP Status
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── 3-TIER HIERARCHY CARDS ─────────────────────────────────────────── */}
      <section className="py-24 bg-bindu-light-grey">
        <div className="container mx-auto px-4 lg:px-8 max-w-6xl">
          <div className="text-center mb-16 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-bindu-orange block">
              Membership Tiers
            </span>
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-bindu-navy uppercase tracking-tight">
              Progress As You Wear
            </h2>
            <p className="text-xs md:text-sm text-bindu-text-muted max-w-lg mx-auto">
              Your tier automatically upgrades as your lifetime spend grows. Tiers never expire once achieved within the season.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            {TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`rounded-3xl p-8 flex flex-col justify-between border relative shadow-sm transition-all duration-300 hover:shadow-xl ${
                  tier.bg
                } ${tier.featured ? "scale-105 border-gray-400 shadow-xl z-10 ring-2 ring-bindu-orange/30" : ""}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${tier.badge}`}>
                      {tier.badgeText}
                    </span>
                    <span className="font-mono font-bold text-xs uppercase opacity-75">
                      {tier.threshold}
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-2xl uppercase tracking-tight">
                    {tier.name}
                  </h3>
                  <p className="text-xs opacity-70 mt-1 mb-6">{tier.sub}</p>

                  <div className="space-y-3.5 border-t border-current/10 pt-6">
                    {tier.features.map((feat) => (
                      <div key={feat} className="flex items-start gap-2.5 text-xs">
                        <Check className="w-4 h-4 shrink-0 text-bindu-orange mt-0.5" />
                        <span className="leading-snug">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-8">
                  <Link href={tier.href} className="block w-full">
                    <button
                      className={`w-full py-4 text-xs font-bold uppercase tracking-widest rounded-xl transition-all shadow-md ${
                        tier.featured
                          ? "bg-bindu-orange hover:bg-white hover:text-bindu-navy text-white"
                          : "bg-bindu-navy hover:bg-bindu-orange text-white"
                      }`}
                    >
                      {tier.cta}
                    </button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE REWARDS CALCULATOR ──────────────────────────────────── */}
      <section className="py-24 bg-bindu-white border-t border-bindu-border-grey">
        <div className="container mx-auto px-4 lg:px-8 max-w-4xl">
          <div className="bg-bindu-light-grey border border-bindu-border-grey rounded-3xl p-8 md:p-12 shadow-sm space-y-8">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-bindu-orange">
                <Calculator className="w-4 h-4" /> VIP Rewards Estimator
              </div>
              <h3 className="text-2xl md:text-4xl font-heading font-bold text-bindu-navy uppercase tracking-tight">
                Calculate Your Annual Value
              </h3>
              <p className="text-xs text-bindu-text-muted max-w-md mx-auto">
                Slide your estimated wardrobe spend to calculate your unlocked tier and financial rewards.
              </p>
            </div>

            {/* Slider */}
            <div className="space-y-4 max-w-xl mx-auto">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-bindu-text-muted">
                  Wardrobe Spend:
                </span>
                <span className="font-mono font-bold text-2xl text-bindu-navy">
                  ৳{calculatorSpend.toLocaleString()}
                </span>
              </div>

              <input
                type="range"
                min={2000}
                max={30000}
                step={1000}
                value={calculatorSpend}
                onChange={(e) => setCalculatorSpend(Number(e.target.value))}
                className="w-full h-2 bg-bindu-border-grey rounded-lg appearance-none cursor-pointer accent-bindu-orange"
              />

              <div className="flex justify-between text-[10px] font-mono text-bindu-text-muted">
                <span>৳2,000 (Member)</span>
                <span>৳6,000 (Silver)</span>
                <span>৳15,000 (Gold Flagship)</span>
                <span>৳30,000</span>
              </div>
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-bindu-border-grey text-center">
              <div className="p-4 bg-white rounded-2xl border border-bindu-border-grey">
                <p className="text-[10px] uppercase font-bold text-bindu-text-muted">Achieved Tier</p>
                <p className="font-heading font-bold text-sm text-bindu-navy mt-1">
                  {calculatorSpend >= 15000 ? "Gold Flagship" : calculatorSpend >= 6000 ? "Silver Arc" : "Arc Member"}
                </p>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-bindu-border-grey">
                <p className="text-[10px] uppercase font-bold text-bindu-text-muted">Points Multiplier</p>
                <p className="font-mono font-bold text-base text-bindu-navy mt-1">
                  {calculatorSpend >= 15000 ? "2.0x" : calculatorSpend >= 6000 ? "1.5x" : "1.0x"}
                </p>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-bindu-border-grey">
                <p className="text-[10px] uppercase font-bold text-bindu-text-muted">Points Earned</p>
                <p className="font-mono font-bold text-base text-bindu-navy mt-1">
                  +{pointsEarned.toLocaleString()} pts
                </p>
              </div>

              <div className="p-4 bg-white rounded-2xl border border-bindu-border-grey bg-amber-50/50">
                <p className="text-[10px] uppercase font-bold text-bindu-orange">Total Value Saved</p>
                <p className="font-mono font-bold text-base text-bindu-orange mt-1">
                  ৳{totalAnnualSavings.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PERKS DEEP DIVE ─────────────────────────────────────────────────── */}
      <section className="py-24 bg-bindu-white">
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-8 bg-bindu-light-grey rounded-3xl border border-bindu-border-grey space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-bindu-navy text-white flex items-center justify-center mx-auto mb-4 shadow-sm">
                <Zap className="w-6 h-6 text-bindu-orange" />
              </div>
              <h4 className="font-heading font-bold text-lg text-bindu-navy uppercase tracking-tight">
                Points That Don't Expire
              </h4>
              <p className="text-xs text-bindu-text-muted leading-relaxed">
                Earn seamlessly with every order. Points stay valid in your account and can be applied anytime at checkout.
              </p>
            </div>

            <div className="text-center p-8 bg-bindu-light-grey rounded-3xl border border-bindu-border-grey space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-bindu-navy text-white flex items-center justify-center mx-auto mb-4 shadow-sm">
                <Clock className="w-6 h-6 text-bindu-orange" />
              </div>
              <h4 className="font-heading font-bold text-lg text-bindu-navy uppercase tracking-tight">
                Early Drop Access
              </h4>
              <p className="text-xs text-bindu-text-muted leading-relaxed">
                Get private access to limited capsule releases hours before the public drop, ensuring your size never sells out.
              </p>
            </div>

            <div className="text-center p-8 bg-bindu-light-grey rounded-3xl border border-bindu-border-grey space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-bindu-navy text-white flex items-center justify-center mx-auto mb-4 shadow-sm">
                <Gift className="w-6 h-6 text-bindu-orange" />
              </div>
              <h4 className="font-heading font-bold text-lg text-bindu-navy uppercase tracking-tight">
                Birthday Privileges
              </h4>
              <p className="text-xs text-bindu-text-muted leading-relaxed">
                Celebrate in style. Receive special store vouchers on your birthday month tailored to your membership tier.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CALL TO ACTION ────────────────────────────────────────────── */}
      <section className="py-20 bg-bindu-navy text-white text-center">
        <div className="container mx-auto px-4 max-w-2xl space-y-6">
          <h2 className="font-heading font-bold text-3xl md:text-5xl uppercase tracking-tight">
            Ready to Join the Inner Circle?
          </h2>
          <p className="text-xs md:text-sm text-bindu-border-grey leading-relaxed">
            Create an account today to start with Arc Member benefits and earn points on your very first order.
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-10 py-4 bg-bindu-orange hover:bg-white hover:text-bindu-navy text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-lg"
            >
              <span>Get Started Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
