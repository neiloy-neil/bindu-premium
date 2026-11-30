import prisma from "@/lib/prisma"
import { Card, CardContent } from "@/components/ui/card"
import PageHeader from "@/components/admin/PageHeader"
import { FilterTabs } from "@/components/admin/FilterTabs"
import AdminPagination from "@/components/admin/AdminPagination"
import DraftOrdersClient, { type QuoteRow, type CartRow } from "./DraftOrdersClient"

export const dynamic = "force-dynamic"

const PAGE_SIZE = 20

function parseItems(raw: string): { name: string; quantity: number }[] {
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.map((i: any) => ({ name: String(i?.name ?? "Item"), quantity: Number(i?.quantity ?? 1) }))
  } catch {
    return []
  }
}

export default async function DraftOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>
}) {
  const params = await searchParams
  const tab = params.tab === "carts" ? "carts" : "quotes"
  const page = Math.max(1, parseInt(params.page || "1"))
  const skip = (page - 1) * PAGE_SIZE

  const [quoteCount, cartCount] = await Promise.all([
    prisma.order.count({ where: { status: "DRAFT" } }).catch(() => 0),
    prisma.draftOrder.count().catch(() => 0),
  ])

  let quotes: QuoteRow[] = []
  let carts: CartRow[] = []

  if (tab === "quotes") {
    const orders = await prisma.order
      .findMany({
        where: { status: "DRAFT" },
        orderBy: { createdAt: "desc" },
        skip,
        take: PAGE_SIZE,
        select: {
          id: true,
          orderNumber: true,
          shippingName: true,
          shippingPhone: true,
          guestEmail: true,
          total: true,
          createdAt: true,
          _count: { select: { items: true } },
        },
      })
      .catch(() => [])
    quotes = orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customer: o.shippingName,
      phone: o.shippingPhone,
      email: o.guestEmail,
      itemCount: o._count.items,
      total: Number(o.total),
      createdAt: o.createdAt.toISOString(),
    }))
  } else {
    const drafts = await prisma.draftOrder
      .findMany({ orderBy: { createdAt: "desc" }, skip, take: PAGE_SIZE })
      .catch(() => [])
    const userIds = drafts.map((d) => d.userId).filter((v): v is string => !!v)
    const users = userIds.length
      ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } }).catch(() => [])
      : []
    const userMap = new Map(users.map((u) => [u.id, u]))
    carts = drafts.map((d) => {
      const u = d.userId ? userMap.get(d.userId) : null
      return {
        id: d.id,
        customer: u?.name || u?.email || d.guestEmail || "Guest",
        email: u?.email || d.guestEmail || null,
        items: parseItems(d.items),
        subtotal: Number(d.subtotal),
        discount: Number(d.discount),
        total: Number(d.total),
        status: d.status,
        note: d.note,
        expiresAt: d.expiresAt ? d.expiresAt.toISOString() : null,
        createdAt: d.createdAt.toISOString(),
      }
    })
  }

  const total = tab === "quotes" ? quoteCount : cartCount
  const totalPages = Math.ceil(total / PAGE_SIZE)

  const tabs = [
    { label: "Quotes", value: "quotes", href: "/admin/draft-orders", count: quoteCount },
    { label: "Saved carts", value: "carts", href: "/admin/draft-orders?tab=carts", count: cartCount },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Draft Orders"
        description="Quotes saved from manual orders, waiting for the customer to confirm. Converting one deducts stock and turns it into a pending order."
      />
      <FilterTabs tabs={tabs} activeValue={tab} />
      <Card>
        <CardContent className="p-0">
          <DraftOrdersClient tab={tab} quotes={quotes} carts={carts} />
          <AdminPagination page={page} totalPages={totalPages} basePath="/admin/draft-orders" />
        </CardContent>
      </Card>
    </div>
  )
}
