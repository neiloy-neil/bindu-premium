import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import { dayKeys, dhakaDayStart, fetchBreakdown, fetchSaleRows, SALE_STATUSES, REVENUE_NOTE, revenueByDay as sumByDay, summarise } from "@/lib/salesMetrics"
import PageHeader from "@/components/admin/PageHeader"
import AnalyticsDashboard from "./AnalyticsDashboard"

export const dynamic = "force-dynamic"

// Repeat customers = customers with more than one delivered order (same population as Net Sales).

export default async function AnalyticsPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/admin/login")

  const d7 = dhakaDayStart(6)
  const d30 = dhakaDayStart(29)
  const d90 = dhakaDayStart(89)

  const [
    saleRows90,
    breakdown30,
    ordersByStatus,
    newCustomers,
    totalCustomers,
    repeatGroups,
    funnel,
    viewGroups,
    cartGroups,
    topSearches,
    zeroSearchRows,
  ] = await Promise.all([
    fetchSaleRows({ createdAt: { gte: d90 } }).catch(() => []),
    fetchBreakdown({ createdAt: { gte: d30 } }).catch(() => null),
    prisma.order.groupBy({ by: ["status"], where: { status: { not: "DRAFT" } }, _count: { _all: true } }).catch(() => []),
    prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: d30 } } }).catch(() => 0),
    prisma.user.count({ where: { role: "CUSTOMER" } }).catch(() => 0),
    prisma.order
      .groupBy({
        by: ["userId"],
        where: { userId: { not: null }, status: { in: [...SALE_STATUSES] } },
        _count: { _all: true },
        having: { userId: { _count: { gt: 1 } } },
      })
      .catch(() => []),
    prisma.funnelEvent.groupBy({ by: ["event"], where: { createdAt: { gte: d30 } }, _count: { _all: true } }).catch(() => []),
    prisma.funnelEvent
      .groupBy({
        by: ["productId"],
        where: { event: "product_view", productId: { not: null }, createdAt: { gte: d30 } },
        _count: { _all: true },
        orderBy: { _count: { productId: "desc" } },
        take: 8,
      })
      .catch(() => []),
    prisma.funnelEvent
      .groupBy({
        by: ["productId"],
        where: { event: "add_to_cart", productId: { not: null }, createdAt: { gte: d30 } },
        _count: { _all: true },
        orderBy: { _count: { productId: "desc" } },
        take: 8,
      })
      .catch(() => []),
    prisma.searchAnalytic
      .groupBy({ by: ["query"], _count: { _all: true }, orderBy: { _count: { query: "desc" } }, take: 10 })
      .catch(() => []),
    prisma.searchAnalytic.findMany({ where: { resultsCount: 0, createdAt: { gte: d30 } }, select: { query: true } }).catch(() => []),
  ])

  const rows30 = saleRows90.filter((r) => r.createdAt >= d30)
  const rows7 = saleRows90.filter((r) => r.createdAt >= d7)
  const s30 = summarise(rows30)
  const byDay = sumByDay(rows30)
  const revenueByDay = dayKeys(29).map(({ key, date }) => ({
    date: date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "Asia/Dhaka" }),
    total: byDay.get(key) ?? 0,
  }))

  const productIds = Array.from(
    new Set([...viewGroups, ...cartGroups].map((r) => r.productId).filter((id): id is string => !!id))
  )
  const names = new Map(
    (await prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true } }).catch(() => [])).map((p) => [p.id, p.name])
  )
  const topList = (rows: typeof viewGroups) => rows.map((r) => ({ name: names.get(r.productId!) ?? "Deleted product", count: r._count._all }))

  const zeroFreq = new Map<string, number>()
  for (const r of zeroSearchRows) zeroFreq.set(r.query, (zeroFreq.get(r.query) ?? 0) + 1)

  return (
    <div className="space-y-4">
      <PageHeader title="Analytics" description={`Store overview — last 30 days unless noted. ${REVENUE_NOTE}`} />
      <AnalyticsDashboard
        revenueByDay={revenueByDay}
        revenue7d={summarise(rows7).revenue}
        revenue30d={s30.revenue}
        revenue90d={summarise(saleRows90).revenue}
        aov={Math.round(s30.aov)}
        orderCount30d={s30.orders}
        placed30d={breakdown30?.placed.count ?? 0}
        pipeline30d={breakdown30?.pipeline.count ?? 0}
        newCustomers={newCustomers}
        totalCustomers={totalCustomers}
        repeatCustomers={repeatGroups.length}
        funnelCounts={Object.fromEntries(funnel.map((f) => [f.event, f._count._all]))}
        topProductViews={topList(viewGroups)}
        topProductCart={topList(cartGroups)}
        topSearches={topSearches.map((s) => ({ query: s.query, count: s._count._all }))}
        zeroResultSearches={Array.from(zeroFreq, ([query, count]) => ({ query, count })).sort((a, b) => b.count - a.count).slice(0, 10)}
        ordersByStatus={ordersByStatus.map((o) => ({ status: o.status, count: o._count._all }))}
      />
    </div>
  )
}
