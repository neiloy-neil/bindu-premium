import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import PageHeader from "@/components/admin/PageHeader"
import { FilterTabs } from "@/components/admin/FilterTabs"
import AdminPagination from "@/components/admin/AdminPagination"
import ResellersClient, { type ResellerRow } from "./ResellersClient"

export const dynamic = "force-dynamic"

const PAGE_SIZE = 25
const STATUSES = ["APPROVED", "PENDING", "SUSPENDED", "REJECTED"] as const
const RESELLER_TYPES = { in: ["RESELLER", "BOTH"] }

export default async function ResellersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>
}) {
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const params = await searchParams
  const search = (params.search || "").trim()
  const status = STATUSES.includes(params.status as any) ? (params.status as string) : ""
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1)

  const where: any = {
    partnerType: RESELLER_TYPES,
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
            { phone: { contains: search } },
            { shopName: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  }

  const [resellers, totalFiltered, byStatus, walletAgg, dropshipOrders] = await Promise.all([
    prisma.affiliate.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        _count: { select: { resellerOrders: true, payoutRequests: true } },
        resellerOrders: {
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { id: true, orderNumber: true, status: true, total: true, resellerProfit: true, advancePaid: true, createdAt: true },
        },
      },
    }),
    prisma.affiliate.count({ where }),
    prisma.affiliate.groupBy({ by: ["status"], where: { partnerType: RESELLER_TYPES }, _count: true }),
    prisma.affiliate.aggregate({ where: { partnerType: RESELLER_TYPES }, _sum: { walletBalance: true } }),
    prisma.order.count({ where: { isResellerOrder: true } }),
  ])

  const countOf = (s: string) => byStatus.find((g) => g.status === s)?._count ?? 0
  const allCount = byStatus.reduce((n, g) => n + g._count, 0)

  const rows: ResellerRow[] = resellers.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone,
    shopName: r.shopName,
    facebookPage: r.facebookPage,
    partnerType: r.partnerType,
    status: r.status,
    resellerDiscountPct: Number(r.resellerDiscountPct),
    walletBalance: Number(r.walletBalance),
    totalEarned: Number(r.totalEarned),
    totalPaid: Number(r.totalPaid),
    isActive: r.isActive,
    payoutMethod: r.payoutMethod,
    payoutNumber: r.payoutNumber,
    createdAt: r.createdAt.toISOString(),
    orderCount: r._count.resellerOrders,
    payoutCount: r._count.payoutRequests,
    recentOrders: r.resellerOrders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      total: Number(o.total),
      profit: Number(o.resellerProfit ?? 0),
      advancePaid: o.advancePaid,
      createdAt: o.createdAt.toISOString(),
    })),
  }))

  const href = (s: string) => {
    const q = new URLSearchParams()
    if (s) q.set("status", s)
    if (search) q.set("search", search)
    const qs = q.toString()
    return `/admin/resellers${qs ? `?${qs}` : ""}`
  }

  const tabs = [
    { label: "All", value: "", href: href(""), count: allCount },
    ...STATUSES.map((s) => ({ label: s[0] + s.slice(1).toLowerCase(), value: s, href: href(s), count: countOf(s) })),
  ]

  const stats = [
    { label: "Resellers", value: allCount.toLocaleString() },
    { label: "Dropship orders", value: dropshipOrders.toLocaleString() },
    { label: "Wallet balances", value: `৳${Number(walletAgg._sum.walletBalance ?? 0).toLocaleString()}` },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Resellers"
        description="Manage reseller shops, wholesale discount tiers and dropship orders. Withdrawals are handled under Payouts."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/payouts">
              <Button variant="outline">Payouts</Button>
            </Link>
            <Link href="/admin/affiliates">
              <Button variant="outline">Affiliates</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{s.label}</p>
              <p className="mt-2 text-2xl font-bold text-bindu-navy">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <FilterTabs tabs={tabs} activeValue={status} />

      <Card>
        <CardContent className="p-0">
          <ResellersClient data={rows} currentSearch={search} />
          <AdminPagination page={page} totalPages={Math.ceil(totalFiltered / PAGE_SIZE) || 1} basePath="/admin/resellers" />
        </CardContent>
      </Card>
    </div>
  )
}
