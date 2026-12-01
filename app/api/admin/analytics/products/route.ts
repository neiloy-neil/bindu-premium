import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { dhakaDayStart, fetchSaleLines, topProductsFrom } from "@/lib/salesMetrics"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  const days = Math.max(1, Number(req.nextUrl.searchParams.get("days") || 30))
  const since = dhakaDayStart(days - 1)

  // Same lines as Dashboard & Reports: sales only, units actually kept, list price x units.
  const lines = await fetchSaleLines({ createdAt: { gte: since } })
  const top = topProductsFrom(lines, 20)

  const productIds = top.map((r) => r.productId)
  const [products, views] = await Promise.all([
    prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, slug: true, images: { take: 1 } },
    }),
    prisma.productView.groupBy({
      by: ["productId"],
      where: { productId: { in: productIds }, createdAt: { gte: since } },
      _count: { id: true },
    }),
  ])
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]))
  const viewMap = Object.fromEntries(views.map((v) => [v.productId, v._count.id]))

  const rows = top.map((r) => ({
    product: productMap[r.productId] || { id: r.productId, name: r.name, slug: "" },
    revenue: r.revenue,
    unitsSold: r.units,
    orders: r.orders,
    views: viewMap[r.productId] || 0,
    conversionRate: viewMap[r.productId] ? ((r.orders / viewMap[r.productId]) * 100).toFixed(1) + "%" : "—",
  }))

  return NextResponse.json({ rows, period: `last ${days} days` })
}
