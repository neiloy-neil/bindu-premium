import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { dhakaDayKey, fetchSaleRows } from "@/lib/salesMetrics"

export const dynamic = "force-dynamic"

const MONTHS = 6
const monthKey = (d: Date) => dhakaDayKey(d).slice(0, 7)
const monthIndex = (key: string) => {
  const [y, m] = key.split("-").map(Number)
  return y * 12 + (m - 1)
}
const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })
}

/**
 * Real customer + cohort data only (no demo fallbacks). Revenue is the same recognised revenue used by
 * Dashboard / Analytics / Reports (lib/salesMetrics): drafts, cancelled and returned orders excluded.
 */
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const topN = Math.min(1000, Math.max(1, Number(req.nextUrl.searchParams.get("topN") || 200)))

    const [users, saleRows] = await Promise.all([
      prisma.user.findMany({
        where: { role: "CUSTOMER" },
        select: { id: true, name: true, email: true, createdAt: true },
      }),
      fetchSaleRows({ userId: { not: null } }),
    ])
    const phones = await prisma.order.findMany({
      where: { userId: { not: null } },
      orderBy: { createdAt: "desc" },
      select: { userId: true, shippingPhone: true },
    })
    const phoneByUser = new Map<string, string>()
    for (const p of phones) if (p.userId && !phoneByUser.has(p.userId)) phoneByUser.set(p.userId, p.shippingPhone)

    const rowsByUser = new Map<string, typeof saleRows>()
    for (const r of saleRows) {
      if (!r.userId) continue
      const arr = rowsByUser.get(r.userId) ?? []
      arr.push(r)
      rowsByUser.set(r.userId, arr)
    }

    const customers = users
      .map((u) => {
        const orders = rowsByUser.get(u.id) ?? []
        const ltv = orders.reduce((s, o) => s + o.revenue, 0)
        const orderCount = orders.filter((o) => !o.isExchange).length
        const last = orders.length ? orders[orders.length - 1].createdAt : null
        const daysSinceLastOrder = last ? Math.floor((Date.now() - +last) / 86400000) : null
        let segment = "New Patron"
        if (ltv >= 25000 || orderCount >= 4) segment = "VIP Arc Gold"
        else if (orderCount >= 2) segment = "Loyal Member"
        else if (daysSinceLastOrder !== null && daysSinceLastOrder > 90) segment = "At Risk"
        return {
          id: u.id,
          name: u.name || "—",
          email: u.email,
          phone: phoneByUser.get(u.id) || "—",
          joined: u.createdAt,
          ltv,
          orderCount,
          avgOrderValue: orderCount > 0 ? ltv / orderCount : 0,
          lastOrder: last,
          daysSinceLastOrder,
          segment,
          _firstJoin: monthKey(u.createdAt),
        }
      })
      .sort((a, b) => b.ltv - a.ltv)

    const rows = customers.slice(0, topN).map(({ _firstJoin, ...r }) => r)
    // Totals use every customer, so they equal the sum of all customer lifetime values.
    const totalLTV = customers.reduce((s, c) => s + c.ltv, 0)
    const segmentCounts = customers.reduce((acc: Record<string, number>, c) => {
      acc[c.segment] = (acc[c.segment] || 0) + 1
      return acc
    }, {})

    // Signup-month cohorts: retention = share of the cohort that ordered in month k after signup;
    // cumulativeLTV = average revenue per cohort member up to month k.
    const nowKey = monthKey(new Date())
    const nowIdx = monthIndex(nowKey)
    const cohorts = Array.from({ length: MONTHS }, (_, i) => {
      const idx = nowIdx - (MONTHS - 1 - i)
      const y = Math.floor(idx / 12)
      const m = (idx % 12) + 1
      const key = `${y}-${String(m).padStart(2, "0")}`
      const members = users.filter((u) => monthKey(u.createdAt) === key)
      const size = members.length
      const monthsAvailable = nowIdx - idx + 1
      const retention: (number | null)[] = []
      const cumulativeLTV: (number | null)[] = []
      let initialSpend = 0
      for (let k = 0; k < MONTHS; k++) {
        if (k >= monthsAvailable || size === 0) {
          retention.push(null)
          cumulativeLTV.push(null)
          continue
        }
        let buyers = 0
        let cumulative = 0
        for (const u of members) {
          const orders = rowsByUser.get(u.id) ?? []
          if (orders.some((o) => monthIndex(monthKey(o.createdAt)) - idx === k)) buyers++
          cumulative += orders.filter((o) => monthIndex(monthKey(o.createdAt)) - idx <= k).reduce((s, o) => s + o.revenue, 0)
          if (k === 0) initialSpend += orders.filter((o) => monthIndex(monthKey(o.createdAt)) === idx).reduce((s, o) => s + o.revenue, 0)
        }
        retention.push(Math.round((buyers / size) * 1000) / 10)
        cumulativeLTV.push(Math.round(cumulative / size))
      }
      return { cohortMonth: key, cohortLabel: monthLabel(key), size, initialSpend: Math.round(initialSpend), retention, cumulativeLTV }
    })

    return NextResponse.json({
      success: true,
      cohorts,
      rows,
      totalLTV,
      segmentCounts,
      averageLTV: customers.length > 0 ? Math.round(totalLTV / customers.length) : 0,
    })
  } catch (error) {
    console.error("Cohort API error:", error)
    return NextResponse.json({ success: false, error: "Failed to load cohort data" }, { status: 500 })
  }
}
