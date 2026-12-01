import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import PageHeader from "@/components/admin/PageHeader"
import { FilterTabs } from "@/components/admin/FilterTabs"
import AdminPagination from "@/components/admin/AdminPagination"
import PayoutsClient, { type PayoutRow } from "./PayoutsClient"

export const dynamic = "force-dynamic"

const PAGE_SIZE = 25
const STATUSES = ["PENDING", "PAID", "REJECTED"] as const

export default async function PayoutsPage({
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
    ...(status ? { status: status === "PAID" ? { in: ["PAID", "APPROVED"] } : status } : {}),
    ...(search
      ? {
          OR: [
            { affiliate: { name: { contains: search, mode: "insensitive" } } },
            { affiliate: { email: { contains: search, mode: "insensitive" } } },
            { affiliate: { phone: { contains: search } } },
            { affiliate: { shopName: { contains: search, mode: "insensitive" } } },
            { transactionId: { contains: search, mode: "insensitive" } },
            { accountDetails: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  }

  const [payouts, totalFiltered, allCount, pendingAgg, paidAgg, rejectedCount] = await Promise.all([
    prisma.payoutRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        affiliate: {
          select: { id: true, name: true, email: true, phone: true, shopName: true, partnerType: true, code: true, walletBalance: true },
        },
      },
    }),
    prisma.payoutRequest.count({ where }),
    prisma.payoutRequest.count(),
    prisma.payoutRequest.aggregate({ where: { status: "PENDING" }, _count: true, _sum: { amount: true } }),
    prisma.payoutRequest.aggregate({ where: { status: { in: ["PAID", "APPROVED"] } }, _count: true, _sum: { amount: true } }),
    prisma.payoutRequest.count({ where: { status: "REJECTED" } }),
  ])

  const rows: PayoutRow[] = payouts.map((p) => ({
    id: p.id,
    amount: Number(p.amount),
    method: p.method,
    accountDetails: p.accountDetails,
    status: p.status,
    transactionId: p.transactionId,
    adminNote: p.adminNote,
    createdAt: p.createdAt.toISOString(),
    processedAt: p.processedAt ? p.processedAt.toISOString() : null,
    affiliate: {
      id: p.affiliate.id,
      name: p.affiliate.name,
      email: p.affiliate.email,
      phone: p.affiliate.phone,
      shopName: p.affiliate.shopName,
      partnerType: p.affiliate.partnerType,
      code: p.affiliate.code,
      walletBalance: Number(p.affiliate.walletBalance),
    },
  }))

  const href = (s: string) => {
    const q = new URLSearchParams()
    if (s) q.set("status", s)
    if (search) q.set("search", search)
    const qs = q.toString()
    return `/admin/payouts${qs ? `?${qs}` : ""}`
  }

  const tabs = [
    { label: "All", value: "", href: href(""), count: allCount },
    { label: "Pending", value: "PENDING", href: href("PENDING"), count: pendingAgg._count },
    { label: "Paid", value: "PAID", href: href("PAID"), count: paidAgg._count },
    { label: "Rejected", value: "REJECTED", href: href("REJECTED"), count: rejectedCount },
  ]

  const pendingTotal = Number(pendingAgg._sum.amount ?? 0)
  const paidTotal = Number(paidAgg._sum.amount ?? 0)

  return (
    <div className="space-y-4">
      <PageHeader
        title="Partner Payouts"
        description="Review withdrawal requests from affiliates and resellers. Send the money from your bKash, Nagad or bank account first, then record the transaction ID here."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/resellers">
              <Button variant="outline">Resellers</Button>
            </Link>
            <Link href="/admin/affiliates">
              <Button variant="outline">Affiliates</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Awaiting payment</p>
            <p className="mt-2 text-2xl font-bold text-bindu-orange">৳{pendingTotal.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">{pendingAgg._count} pending request{pendingAgg._count === 1 ? "" : "s"}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Paid out to date</p>
            <p className="mt-2 text-2xl font-bold text-bindu-navy">৳{paidTotal.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">{paidAgg._count} completed payout{paidAgg._count === 1 ? "" : "s"}</p>
          </CardContent>
        </Card>
      </div>

      <FilterTabs tabs={tabs} activeValue={status} />

      <Card>
        <CardContent className="p-0">
          <PayoutsClient data={rows} currentSearch={search} />
          <AdminPagination page={page} totalPages={Math.ceil(totalFiltered / PAGE_SIZE) || 1} basePath="/admin/payouts" />
        </CardContent>
      </Card>
    </div>
  )
}
