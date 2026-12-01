import { fetchSaleRows } from "@/lib/salesMetrics"
import prisma from "./prisma"
import { sendLoyaltyPointsEarned, sendLoyaltyTierUpgrade } from "./email"

export type VipTier = "MEMBER" | "SILVER" | "GOLD"

export interface CustomerTierInfo {
  tier: VipTier
  tierLabel: string
  lifetimeSpend: number
  pointsMultiplier: number
  discountPct: number
  freeShipping: boolean
  earlyAccessHours: number
  nextTier: VipTier | null
  nextTierLabel: string | null
  nextTierThreshold: number | null
  amountToNextTier: number
  progressPct: number
}

export const TIER_THRESHOLDS = {
  MEMBER: 0,
  SILVER: 6000,
  GOLD: 15000,
}

export async function getCustomerTier(userId: string): Promise<CustomerTierInfo> {
  // Same revenue definition as every admin report (lib/salesMetrics)
  const saleRows = await fetchSaleRows({ userId }).catch(() => [])
  const lifetimeSpend = saleRows.reduce((s, r) => s + r.revenue, 0)

  if (lifetimeSpend >= TIER_THRESHOLDS.GOLD) {
    return {
      tier: "GOLD",
      tierLabel: "Gold Flagship",
      lifetimeSpend,
      pointsMultiplier: 2.0,
      discountPct: 10,
      freeShipping: true,
      earlyAccessHours: 6,
      nextTier: null,
      nextTierLabel: null,
      nextTierThreshold: null,
      amountToNextTier: 0,
      progressPct: 100,
    }
  }

  if (lifetimeSpend >= TIER_THRESHOLDS.SILVER) {
    const nextTierThreshold = TIER_THRESHOLDS.GOLD
    const span = nextTierThreshold - TIER_THRESHOLDS.SILVER
    const currentProgress = lifetimeSpend - TIER_THRESHOLDS.SILVER
    const progressPct = Math.min(99, Math.round((currentProgress / span) * 100))
    const amountToNextTier = nextTierThreshold - lifetimeSpend

    return {
      tier: "SILVER",
      tierLabel: "Silver Arc",
      lifetimeSpend,
      pointsMultiplier: 1.5,
      discountPct: 5,
      freeShipping: false,
      earlyAccessHours: 2,
      nextTier: "GOLD",
      nextTierLabel: "Gold Flagship",
      nextTierThreshold,
      amountToNextTier,
      progressPct,
    }
  }

  const nextTierThreshold = TIER_THRESHOLDS.SILVER
  const progressPct = Math.min(99, Math.round((lifetimeSpend / nextTierThreshold) * 100))
  const amountToNextTier = nextTierThreshold - lifetimeSpend

  return {
    tier: "MEMBER",
    tierLabel: "Arc Member",
    lifetimeSpend,
    pointsMultiplier: 1.0,
    discountPct: 0,
    freeShipping: false,
    earlyAccessHours: 0,
    nextTier: "SILVER",
    nextTierLabel: "Silver Arc",
    nextTierThreshold,
    amountToNextTier,
    progressPct,
  }
}

export async function awardPointsForOrder(
  userId: string,
  orderId: string,
  orderTotal: number
): Promise<number> {
  // Idempotent — payment webhooks/callbacks/verify polling can all fire for the same order.
  const alreadyAwarded = await prisma.loyaltyPoint.findFirst({ where: { orderId, type: "EARNED" } })
  if (alreadyAwarded) return 0

  const [tierInfo, setting] = await Promise.all([
    getCustomerTier(userId),
    prisma.setting.findUnique({ where: { key: "points_per_taka" } }).catch(() => null),
  ])

  const baseRate = Number(setting?.value ?? 1)
  const basePoints = Math.floor(orderTotal / 10) * baseRate
  const totalPoints = Math.round(basePoints * tierInfo.pointsMultiplier)

  if (totalPoints <= 0) return 0

  await prisma.loyaltyPoint.create({
    data: {
      userId,
      points: totalPoints,
      type: "EARNED",
      description: `Order reward (${tierInfo.tierLabel} - ${tierInfo.pointsMultiplier}x)`,
      orderId,
    },
  })

  // Customer emails are best-effort and must never fail the payment flow.
  notifyLoyalty(userId, totalPoints, orderTotal, tierInfo).catch(() => {})

  return totalPoints
}

async function notifyLoyalty(userId: string, points: number, orderTotal: number, tierInfo: CustomerTierInfo) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, name: true } })
  if (!user?.email) return
  const name = user.name || "there"
  const balance = await getLoyaltyBalance(userId)
  await sendLoyaltyPointsEarned({ to: user.email, customerName: name, points, balance })
  // Tier upgrade = lifetime spend crossed a threshold with this order.
  const before = tierInfo.lifetimeSpend - orderTotal
  const crossed = [TIER_THRESHOLDS.SILVER, TIER_THRESHOLDS.GOLD].some((t) => before < t && tierInfo.lifetimeSpend >= t)
  if (crossed) await sendLoyaltyTierUpgrade({ to: user.email, customerName: name, tier: tierInfo.tierLabel })
}

export async function getLoyaltyBalance(userId: string): Promise<number> {
  const agg = await prisma.loyaltyPoint.aggregate({
    where: { userId },
    _sum: { points: true },
  })
  return Math.max(0, agg._sum.points ?? 0)
}

export function generateReferralCode(userId: string): string {
  const base = userId.replace(/-/g, "").slice(0, 4).toUpperCase()
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `${base}${rand}`
}

export async function getSettings() {
  const settings = await prisma.setting.findMany({
    where: { key: { in: ["points_per_taka", "points_redemption_rate"] } },
  })
  const map = settings.reduce((acc, s) => {
    acc[s.key] = s.value
    return acc
  }, {} as Record<string, string>)

  // default: 10 points = 1 taka
  const redemptionRate = map["points_redemption_rate"] ? Number(map["points_redemption_rate"]) : 10
  return { pointsPerTaka: map["points_per_taka"] ? Number(map["points_per_taka"]) : 1, redemptionRate }
}

export async function redeemPoints(userId: string, pointsToRedeem: number) {
  const currentBalance = await getLoyaltyBalance(userId)
  if (pointsToRedeem > currentBalance) {
    throw new Error("Insufficient point balance")
  }

  const { redemptionRate } = await getSettings()
  const discountValue = pointsToRedeem / redemptionRate

  await prisma.loyaltyPoint.create({
    data: {
      userId,
      points: -pointsToRedeem,
      type: "REDEEMED",
      description: "Redeemed for order discount",
    },
  })

  return discountValue
}

// Reverses points earned for this order when it is cancelled or returned.
// The live LoyaltyPointType enum has no CLAWBACK value, so the reversal is
// stored as a negative ADJUSTED row tagged with CLAWBACK_DESCRIPTION.
// Idempotent: safe to call on every CANCELLED/RETURNED transition.
const CLAWBACK_DESCRIPTION = "Reversed — order cancelled or returned"

export async function clawbackPointsForOrder(orderId: string) {
  const alreadyClawedBack = await prisma.loyaltyPoint.findFirst({
    where: { orderId, type: "ADJUSTED", description: CLAWBACK_DESCRIPTION },
  })
  if (alreadyClawedBack) return 0

  const earned = await prisma.loyaltyPoint.findMany({
    where: { orderId, type: "EARNED", points: { gt: 0 } },
  })
  const totalEarned = earned.reduce((sum, p) => sum + p.points, 0)
  if (totalEarned <= 0) return 0

  await prisma.loyaltyPoint.create({
    data: {
      userId: earned[0].userId,
      points: -totalEarned,
      type: "ADJUSTED",
      orderId,
      description: CLAWBACK_DESCRIPTION,
    },
  })
  return totalEarned
}

export async function getHistory(userId: string) {
  return prisma.loyaltyPoint.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  })
}

export const awardPoints = awardPointsForOrder
export const getBalance = getLoyaltyBalance
