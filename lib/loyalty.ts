import prisma from "./prisma"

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
  const orderAgg = await prisma.order.aggregate({
    where: {
      userId,
      status: { notIn: ["CANCELLED", "REFUNDED"] },
    },
    _sum: { total: true },
  }).catch(() => ({ _sum: { total: 0 } }))

  const lifetimeSpend = Number(orderAgg._sum.total ?? 0)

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

  return totalPoints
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

export const awardPoints = awardPointsForOrder
export const getBalance = getLoyaltyBalance
