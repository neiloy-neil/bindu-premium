import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import type { OrderStatus } from "@prisma/client"
import PageHeader from "@/components/admin/PageHeader"
import AnalyticsDashboard from "./AnalyticsDashboard"

export const dynamic = "force-dynamic"

const EXCLUDED: OrderStatus[] = ["CANCELLED", "DRAFT"]
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(0, 0, 0, 0)
  return d
}

export default async function AnalyticsPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/admin/login")

  const d7 = daysAgo(6)
  const d30 = daysAgo(29)
  const d90 = daysAgo(89)
  const counted = { status: { notIn: EXCLUDED }, orderType: { not: "EXCHANGE" } }

  const [
    revenueOrders,
    revenue7,
    revenue30,
    revenue90,
    aov,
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
    prisma.order.findMany({ where: { createdAt: { gte: d30 }, ...counted }, select: { createdAt: true, total: true } }).catch(() => []),
    prisma.order.aggregate({ where: { createdAt: { gte: d7 }, ...counted }, _sum: { total: true } }).catch(() => null),
    prisma.order.aggregate({ where: { createdAt: { gte: d30 }, ...counted }, _sum: { total: true } }).catch(() => null),
    prisma.order.aggregate({ where: { createdAt: { gte: d90 }, ...counted }, _sum: { total: true } }).catch(() => null),
    prisma.order.aggregate({ where: { createdAt: { gte: d30 }, ...counted }, _avg: { total: true }, _count: { _all: true } }).catch(() => null),
    prisma.order.groupBy({ by: ["status"], where: { status: { not: "DRAFT" } }, _count: { _all: true } }).catch(() => []),
    prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: d30 } } }).catch(() => 0),
    prisma.user.count({ where: { role: "CUSTOMER" } }).catch(() => 0),
    prisma.order
      .groupBy({
        by: ["userId"],
        where: { userId: { not: null }, status: { notIn: EXCLUDED } },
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

  const byDay = new Map<string, number>()
  for (const o of revenueOrders) byDay.set(dayKey(o.createdAt), (byDay.get(dayKey(o.createdAt)) ?? 0) + Number(o.total))
  const revenueByDay = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(d30.getTime() + i * 86400000)
    return {
      date: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "Asia/Dhaka" }),
      total: byDay.get(dayKey(d)) ?? 0,
    }
  })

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
      <PageHeader title="Analytics" description="Store overview — last 30 days unless noted" />
      <AnalyticsDashboard
        revenueByDay={revenueByDay}
        revenue7d={Number(revenue7?._sum.total ?? 0)}
        revenue30d={Number(revenue30?._sum.total ?? 0)}
        revenue90d={Number(revenue90?._sum.total ?? 0)}
        aov={Math.round(Number(aov?._avg.total ?? 0))}
        orderCount30d={aov?._count._all ?? 0}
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
