"use client"

import { useState } from "react"
import Link from "next/link"
import { Sparkles, Crown, ShieldCheck, ArrowUpRight, TrendingUp, Gift, Zap, Clock, Truck, ChevronRight } from "lucide-react"

export interface CustomerTierInfo {
  tier: "MEMBER" | "SILVER" | "GOLD"
  tierLabel: string
  lifetimeSpend: number
  pointsMultiplier: number
  discountPct: number
  freeShipping: boolean
  earlyAccessHours: number
  nextTier: "MEMBER" | "SILVER" | "GOLD" | null
  nextTierLabel: string | null
  nextTierThreshold: number | null
  amountToNextTier: number
  progressPct: number
}

export interface LoyaltyTransaction {
  id: string
  points: number
  type: "EARNED" | "REDEEMED" | "ADJUSTED" | "EXPIRED"
  description: string
  orderId?: string | null
  createdAt: string
}

export default function VipMembershipCard({
  userName,
  balance,
  takaValue,
  tierInfo,
  history,
}: {
  userName: string
  balance: number
  takaValue: number
  tierInfo?: CustomerTierInfo | null
  history: LoyaltyTransaction[]
}) {
  const [filter, setFilter] = useState<"ALL" | "EARNED" | "REDEEMED">("ALL")

  const tier = tierInfo?.tier || "MEMBER"
  const tierLabel = tierInfo?.tierLabel || "Arc Member"
  const multiplier = tierInfo?.pointsMultiplier || 1.0
  const discountPct = tierInfo?.discountPct || 0

  const filteredHistory = history.filter((item) => {
    if (filter === "ALL") return true
    return item.type === filter
  })

  // Theme styling for the digital metallic VIP pass
  const cardThemes = {
    MEMBER: {
      bg: "bg-gradient-to-br from-[#071B3B] via-[#0C2D60] to-[#041024]",
      border: "border-[#1E3E73]",
      badgeBg: "bg-white/10 text-white border-white/20",
      accent: "text-bindu-orange",
      pill: "bg-bindu-orange text-white",
      sheen: "from-white/10 to-transparent",
    },
    SILVER: {
      bg: "bg-gradient-to-br from-[#2C3539] via-[#4A5358] to-[#1E2428]",
      border: "border-gray-400/50",
      badgeBg: "bg-gradient-to-r from-gray-200 to-gray-400 text-black border-white/40",
      accent: "text-gray-200",
      pill: "bg-gray-200 text-black",
      sheen: "from-white/25 via-white/5 to-transparent",
    },
    GOLD: {
      bg: "bg-gradient-to-br from-[#4A3206] via-[#78520C] to-[#2B1D04]",
      border: "border-[#E5B54F]/60",
      badgeBg: "bg-gradient-to-r from-[#FFE082] to-[#FFB300] text-black border-amber-300 font-bold",
      accent: "text-[#FFD54F]",
      pill: "bg-[#FFD54F] text-black",
      sheen: "from-amber-200/30 via-yellow-100/10 to-transparent",
    },
  }

  const currentTheme = cardThemes[tier]

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* ── DIGITAL METALLIC VIP PASS ────────────────────────────────────────── */}
      <div className="relative group">
        <div
          className={`relative w-full aspect-[1.7/1] md:aspect-[2.1/1] max-w-xl mx-auto rounded-3xl p-6 md:p-8 text-white ${currentTheme.bg} border ${currentTheme.border} shadow-2xl overflow-hidden transition-all duration-500 hover:scale-[1.01]`}
        >
          {/* Metallic Sheen Reflections */}
          <div
            className={`absolute -right-20 -top-20 w-80 h-80 rounded-full bg-gradient-to-br ${currentTheme.sheen} blur-2xl pointer-events-none`}
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent pointer-events-none" />

          {/* Top Row: Brand & Tier Badge */}
          <div className="flex items-start justify-between relative z-10">
            <div>
              <p className="text-[10px] md:text-xs font-mono font-bold tracking-[0.25em] uppercase text-white/70">
                BINDU PREMIUM CLUB
              </p>
              <h3 className="font-heading font-black text-xl md:text-2xl tracking-wider text-white mt-0.5">
                ARC PASS
              </h3>
            </div>

            <div
              className={`px-3.5 py-1 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-widest border flex items-center gap-1.5 shadow-sm ${currentTheme.badgeBg}`}
            >
              {tier === "GOLD" ? (
                <Crown className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{tierLabel}</span>
            </div>
          </div>

          {/* Middle Row: Member Details & Multiplier */}
          <div className="my-auto py-3 relative z-10 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/60 font-medium">
                Cardholder
              </p>
              <p className="font-heading font-bold text-base md:text-lg tracking-wide text-white truncate max-w-[200px] md:max-w-[280px]">
                {userName || "Valued Member"}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider text-white/60 font-medium">
                Multiplier
              </p>
              <p className="font-mono font-bold text-base md:text-lg text-white">
                {multiplier}x Points
              </p>
            </div>
          </div>

          {/* Bottom Row: Balance & Value */}
          <div className="pt-2 border-t border-white/10 flex items-end justify-between relative z-10">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-white/60 font-medium">
                Reward Points Balance
              </p>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-mono font-black text-2xl md:text-3xl tracking-tight text-white">
                  {balance.toLocaleString()}
                </span>
                <span className="text-xs font-bold text-white/70 uppercase">pts</span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase tracking-wider text-white/60 block">
                Cash Value
              </span>
              <span className="font-mono font-bold text-lg md:text-xl text-white">
                ≈ ৳{takaValue.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── TIER PROGRESSION METER ────────────────────────────────────────────── */}
      {tierInfo && (
        <div className="bg-bindu-white border border-bindu-border-grey rounded-2xl p-6 md:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-bindu-navy" />
                <h4 className="font-heading font-bold text-lg text-bindu-navy">
                  Tier Status: {tierLabel}
                </h4>
              </div>
              <p className="text-xs text-bindu-text-muted mt-1">
                Lifetime Qualified Spend:{" "}
                <strong className="font-mono text-bindu-navy">
                  ৳{tierInfo.lifetimeSpend.toLocaleString()}
                </strong>
              </p>
            </div>

            {tierInfo.nextTier && (
              <div className="text-left md:text-right">
                <span className="text-xs text-bindu-orange font-bold uppercase tracking-wider block">
                  Spend ৳{tierInfo.amountToNextTier.toLocaleString()} more
                </span>
                <span className="text-[11px] text-bindu-text-muted">
                  to unlock {tierInfo.nextTierLabel} status
                </span>
              </div>
            )}
          </div>

          {/* Progress Bar */}
          {tierInfo.nextTier && (
            <div className="space-y-2">
              <div className="w-full h-3 bg-bindu-light-grey rounded-full overflow-hidden p-0.5 border border-bindu-border-grey">
                <div
                  className="h-full bg-gradient-to-r from-bindu-navy via-bindu-orange to-bindu-orange rounded-full transition-all duration-1000"
                  style={{ width: `${tierInfo.progressPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-bindu-text-muted">
                <span>{tierLabel}</span>
                <span>{tierInfo.progressPct}%</span>
                <span>{tierInfo.nextTierLabel}</span>
              </div>
            </div>
          )}

          {/* Active Tier Perks Badges */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-bindu-border-grey/80">
            <div className="p-3 bg-bindu-light-grey rounded-xl border border-bindu-border-grey text-center">
              <Zap className="w-4 h-4 mx-auto text-bindu-orange mb-1" />
              <p className="text-[10px] uppercase tracking-wider text-bindu-text-muted font-bold">
                Earning Rate
              </p>
              <p className="font-bold text-xs text-bindu-navy mt-0.5">{multiplier}x Points</p>
            </div>

            <div className="p-3 bg-bindu-light-grey rounded-xl border border-bindu-border-grey text-center">
              <Gift className="w-4 h-4 mx-auto text-bindu-orange mb-1" />
              <p className="text-[10px] uppercase tracking-wider text-bindu-text-muted font-bold">
                VIP Discount
              </p>
              <p className="font-bold text-xs text-bindu-navy mt-0.5">
                {discountPct > 0 ? `${discountPct}% Sitewide` : "Standard"}
              </p>
            </div>

            <div className="p-3 bg-bindu-light-grey rounded-xl border border-bindu-border-grey text-center">
              <Clock className="w-4 h-4 mx-auto text-bindu-orange mb-1" />
              <p className="text-[10px] uppercase tracking-wider text-bindu-text-muted font-bold">
                Drop Access
              </p>
              <p className="font-bold text-xs text-bindu-navy mt-0.5">
                {tierInfo.earlyAccessHours > 0
                  ? `${tierInfo.earlyAccessHours}h Early Access`
                  : "General Release"}
              </p>
            </div>

            <div className="p-3 bg-bindu-light-grey rounded-xl border border-bindu-border-grey text-center">
              <Truck className="w-4 h-4 mx-auto text-bindu-orange mb-1" />
              <p className="text-[10px] uppercase tracking-wider text-bindu-text-muted font-bold">
                Delivery Perk
              </p>
              <p className="font-bold text-xs text-bindu-navy mt-0.5">
                {tierInfo.freeShipping ? "Free Always" : "Free Above ৳1,000"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── POINTS TRANSACTION LEDGER ────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-heading font-bold text-xl text-bindu-navy">Points History</h3>
          <div className="flex items-center gap-1.5 bg-bindu-light-grey p-1 rounded-xl border border-bindu-border-grey">
            <button
              onClick={() => setFilter("ALL")}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                filter === "ALL" ? "bg-white text-bindu-navy shadow-xs" : "text-bindu-text-muted hover:text-bindu-navy"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter("EARNED")}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                filter === "EARNED" ? "bg-white text-bindu-navy shadow-xs" : "text-bindu-text-muted hover:text-bindu-navy"
              }`}
            >
              Earned
            </button>
            <button
              onClick={() => setFilter("REDEEMED")}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                filter === "REDEEMED" ? "bg-white text-bindu-navy shadow-xs" : "text-bindu-text-muted hover:text-bindu-navy"
              }`}
            >
              Redeemed
            </button>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-12 text-center bg-bindu-white border border-bindu-border-grey rounded-2xl space-y-3">
            <Gift className="w-8 h-8 text-bindu-border-grey mx-auto" />
            <p className="text-sm text-bindu-text-muted">No points transactions recorded yet.</p>
            <Link
              href="/shop"
              className="inline-block text-xs font-bold text-bindu-orange hover:underline uppercase tracking-wider"
            >
              Explore Products & Start Earning →
            </Link>
          </div>
        ) : (
          <div className="bg-bindu-white border border-bindu-border-grey rounded-2xl overflow-hidden divide-y divide-bindu-border-grey">
            {filteredHistory.map((item) => (
              <div
                key={item.id}
                className="p-4 md:p-5 flex items-center justify-between gap-4 hover:bg-bindu-light-grey/40 transition-colors"
              >
                <div>
                  <p className="font-heading font-bold text-sm text-bindu-navy">
                    {item.description}
                  </p>
                  <p className="text-[11px] text-bindu-text-muted mt-0.5">
                    {new Date(item.createdAt).toLocaleDateString("en-BD", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`font-mono font-bold text-sm md:text-base ${
                      item.type === "EARNED" ? "text-green-600" : "text-bindu-red"
                    }`}
                  >
                    {item.type === "EARNED" ? `+${item.points}` : `-${Math.abs(item.points)}`} pts
                  </span>
                  <span className="text-[10px] text-bindu-text-muted block font-mono">
                    ≈ ৳{(Math.abs(item.points) * 0.1).toFixed(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── REFERRAL QUICK PROMPT ────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-bindu-navy to-[#0F326E] text-white rounded-2xl p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
        <div className="space-y-1 text-center sm:text-left">
          <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-orange">
            Referral Perk
          </span>
          <h4 className="font-heading font-bold text-lg md:text-xl text-white">
            Give ৳100, Earn 500 Points
          </h4>
          <p className="text-xs text-white/80 max-w-md">
            Invite friends with your unique code. They get ৳100 off their first order, and you earn 500 VIP points automatically.
          </p>
        </div>
        <Link
          href="/account?tab=affiliate"
          className="px-6 py-3 bg-white text-bindu-navy hover:bg-bindu-orange hover:text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-colors shadow-sm shrink-0"
        >
          View Referral Code
        </Link>
      </div>
    </div>
  )
}
