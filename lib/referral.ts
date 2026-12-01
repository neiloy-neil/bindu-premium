import prisma from "./prisma"
import { sendReferralReward } from "./email"

const REFEREE_CREDIT = 100
const REFERRER_POINTS = 500

// Attach a newly created account to whoever referred them, when the stored
// referral cookie value matches another customer's referral code. Call once
// at account creation; never throws.
export async function linkReferralIfPresent(newUserId: string, refCookieValue: string | null | undefined): Promise<void> {
  if (!refCookieValue) return
  try {
    const referrer = await prisma.user.findUnique({ where: { referralCode: refCookieValue.toUpperCase() } })
    if (!referrer || referrer.id === newUserId) return
    await prisma.user.update({ where: { id: newUserId }, data: { referredByCode: referrer.referralCode } })
  } catch {
    // Never let referral attribution break account creation
  }
}

export async function processReferral(refereeId: string, referralCode: string, orderId: string): Promise<void> {
  const code = referralCode.trim().toUpperCase()
  if (!code || !orderId || !refereeId) return

  const referrer = await prisma.user.findUnique({
    where: { referralCode: code },
    select: { id: true },
  })
  if (!referrer || referrer.id === refereeId) return

  // Idempotency — only one reward per order
  const alreadyClaimed = await prisma.referralLog.findFirst({ where: { orderId } })
  if (alreadyClaimed) return

  // Only first qualifying order earns the referral bonus
  const prevOrders = await prisma.order.count({
    where: {
      userId: refereeId,
      id: { not: orderId },
      status: { in: ["CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"] },
    },
  })
  if (prevOrders > 0) return

  await prisma.$transaction([
    prisma.storeCredit.upsert({
      where: { userId: refereeId },
      create: { userId: refereeId, balance: REFEREE_CREDIT },
      update: { balance: { increment: REFEREE_CREDIT } },
    }),
    prisma.storeCreditTransaction.create({
      data: { userId: refereeId, amount: REFEREE_CREDIT, type: "CREDIT", reason: `Referral welcome bonus — order:${orderId}` },
    }),
    prisma.loyaltyPoint.create({
      data: { userId: referrer.id, points: REFERRER_POINTS, type: "EARNED", description: `Referral reward`, orderId },
    }),
    prisma.referralLog.create({
      data: { referrerId: referrer.id, refereeId, orderId, creditAmount: REFEREE_CREDIT, pointsAmount: REFERRER_POINTS },
    }),
    prisma.user.update({
      where: { id: refereeId },
      data: { referredByCode: code },
    }),
  ])

  // Best-effort reward emails to both sides.
  try {
    const [referrerUser, refereeUser] = await Promise.all([
      prisma.user.findUnique({ where: { id: referrer.id }, select: { email: true, name: true } }),
      prisma.user.findUnique({ where: { id: refereeId }, select: { email: true, name: true } }),
    ])
    if (referrerUser?.email) {
      await sendReferralReward({
        to: referrerUser.email,
        customerName: referrerUser.name || "there",
        friend: refereeUser?.name || undefined,
        reward: `${REFERRER_POINTS} loyalty points`,
      }).catch(() => {})
    }
    if (refereeUser?.email) {
      await sendReferralReward({
        to: refereeUser.email,
        customerName: refereeUser.name || "there",
        reward: `৳${REFEREE_CREDIT} store credit`,
      }).catch(() => {})
    }
  } catch {}
}
