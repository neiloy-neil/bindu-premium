import prisma from "@/lib/prisma"
import { LoyaltyClient } from "./LoyaltyClient"
import PageHeader from "@/components/admin/PageHeader"
import { fetchSaleRows } from "@/lib/salesMetrics"

export const dynamic = "force-dynamic"

export default async function LoyaltyPage() {
  const saleRows = await fetchSaleRows().catch(() => [])
  const saleById = new Map(saleRows.map((s) => [s.id, s]))
  const [users, settings] = await Promise.all([
    prisma.user.findMany({
      include: {
        loyaltyPoints: true,
        customerTags: true,
        orders: {
          select: { id: true },
        },
      },
    }),
    prisma.setting.findMany({
      where: {
        key: {
          in: [
            "points_per_taka",
            "points_redemption_rate",
            "tier_silver_threshold",
            "tier_gold_threshold",
            "tier_silver_multiplier",
            "tier_gold_multiplier",
          ],
        },
      },
    }),
  ])

  const settingsMap = settings.reduce((acc, s) => {
    acc[s.key] = s.value
    return acc
  }, {} as Record<string, string>)

  const silverThreshold = Number(settingsMap["tier_silver_threshold"] || 6000)
  const goldThreshold = Number(settingsMap["tier_gold_threshold"] || 15000)

  const customers = users
    .map((user) => {
      let earned = 0
      let redeemed = 0
      user.loyaltyPoints.forEach((lp) => {
        if (lp.points > 0) earned += lp.points
        else redeemed += Math.abs(lp.points)
      })

      const lifetimeSpend = user.orders.reduce((sum, o) => sum + (saleById.get(o.id)?.revenue ?? 0), 0)

      // Check for manual tier override tag
      const overrideTag = user.customerTags.find((t) => t.tag.startsWith("TIER:"))?.tag.replace("TIER:", "")

      let tier: "MEMBER" | "SILVER" | "GOLD" = "MEMBER"
      if (overrideTag === "GOLD" || (!overrideTag && lifetimeSpend >= goldThreshold)) {
        tier = "GOLD"
      } else if (overrideTag === "SILVER" || (!overrideTag && lifetimeSpend >= silverThreshold)) {
        tier = "SILVER"
      }

      return {
        id: user.id,
        name: user.name || "N/A",
        email: user.email,
        phone: user.phone || "",
        currentBalance: Math.max(0, earned - redeemed),
        totalEarned: earned,
        totalRedeemed: redeemed,
        lifetimeSpend,
        tier,
        isOverridden: !!overrideTag,
      }
    })
    .sort((a, b) => b.currentBalance - a.currentBalance)

  return (
    <div className="flex-1 space-y-6">
      <PageHeader
        title="Bindu Arc VIP Loyalty & Rewards"
        description="Manage customer tiers (Member, Silver Arc, Gold Flagship), points balances, custom adjustments, and global loyalty multipliers."
      />
      <LoyaltyClient
        customers={customers}
        initialSettings={{
          pointsPerTaka: settingsMap["points_per_taka"] || "1",
          pointsRedemptionRate: settingsMap["points_redemption_rate"] || "10",
          tierSilverThreshold: settingsMap["tier_silver_threshold"] || "6000",
          tierGoldThreshold: settingsMap["tier_gold_threshold"] || "15000",
          tierSilverMultiplier: settingsMap["tier_silver_multiplier"] || "1.5",
          tierGoldMultiplier: settingsMap["tier_gold_multiplier"] || "2.0",
        }}
      />
    </div>
  )
}
