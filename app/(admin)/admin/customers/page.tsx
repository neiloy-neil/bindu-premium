import prisma from "@/lib/prisma"
import { CustomerClient } from "./CustomerClient"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Upload } from "lucide-react"
import PageHeader from "@/components/admin/PageHeader"
import { fetchSaleRows } from "@/lib/salesMetrics"

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>
}) {
  const { search = "" } = await searchParams

  const searchWhere = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
        ],
      }
    : {}

  // Same revenue definition as Dashboard / Analytics / Reports / Cohorts: every order except draft,
  // cancelled and returned; partial deliveries count only the items kept.
  const saleRows = await fetchSaleRows().catch(() => [])
  const saleById = new Map(saleRows.map((s) => [s.id, s]))
  const spentOf = (orders: { id: string }[]) => orders.reduce((sum, o) => sum + (saleById.get(o.id)?.revenue ?? 0), 0)
  const countOf = (orders: { id: string }[]) => orders.filter((o) => saleById.has(o.id) && !saleById.get(o.id)!.isExchange).length

  // Registered users
  const users = await prisma.user.findMany({
    where: searchWhere,
    include: {
      orders: { orderBy: { createdAt: "desc" } },
      customerTags: true,
    },
    orderBy: { createdAt: "desc" },
  })

  // Guest orders (no user account) — includes orders with AND without guestEmail
  const guestOrders = await prisma.order.findMany({
    where: {
      userId: null,
      ...(search
        ? {
            OR: [
              { shippingName: { contains: search, mode: "insensitive" } },
              { guestEmail: { contains: search, mode: "insensitive" } },
              { shippingPhone: { contains: search } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  })

  // Group by guestEmail when present, otherwise by "name|phone" fingerprint
  const guestMap = new Map<string, typeof guestOrders>()
  for (const o of guestOrders) {
    const key = o.guestEmail
      ? `email:${o.guestEmail}`
      : `name:${(o.shippingName || "Guest").toLowerCase().trim()}|${(o.shippingPhone || "").trim()}`
    if (!guestMap.has(key)) guestMap.set(key, [])
    guestMap.get(key)!.push(o)
  }

  const registeredCustomers = users.map((user) => {
    const totalSpent = spentOf(user.orders)
    return {
      id: user.id,
      name: user.name || "—",
      email: user.email,
      phone: user.phone || "—",
      role: user.role,
      isLocked: user.isLocked,
      joinedDate: user.createdAt.toISOString(),
      totalOrders: countOf(user.orders),
      totalSpent,
      tags: user.customerTags.map((t) => t.tag),
      lastOrderAt: user.orders[0]?.createdAt.toISOString() ?? user.createdAt.toISOString(),
      orders: user.orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        total: Number(o.total),
        createdAt: o.createdAt.toISOString(),
      })),
    }
  })

  const guestCustomers = Array.from(guestMap.entries()).map(([, orders]) => {
    const latest = orders[0]
    const totalSpent = spentOf(orders)
    const email = latest.guestEmail ?? `guest-${latest.id}@no-email`
    return {
      id: `guest:${email}`,
      name: latest.shippingName || "Guest",
      email: latest.guestEmail ?? "—",
      phone: latest.shippingPhone || "—",
      role: "GUEST",
      isLocked: false,
      joinedDate: latest.createdAt.toISOString(),
      totalOrders: countOf(orders),
      totalSpent,
      tags: [] as string[],
      lastOrderAt: latest.createdAt.toISOString(),
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        total: Number(o.total),
        createdAt: o.createdAt.toISOString(),
      })),
    }
  })

  // Merge and sort by most recent activity
  const customers = [...registeredCustomers, ...guestCustomers].sort(
    (a, b) => new Date(b.lastOrderAt).getTime() - new Date(a.lastOrderAt).getTime()
  )

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customers"
        description={`${registeredCustomers.length} registered · ${guestCustomers.length} guests`}
        actions={
          <Link href="/admin/customers/import">
            <Button variant="outline" size="sm"><Upload className="w-4 h-4 mr-2" /> Import CSV</Button>
          </Link>
        }
      />
      <CustomerClient data={customers} />
    </div>
  )
}
