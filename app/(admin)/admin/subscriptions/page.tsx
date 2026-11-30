import prisma from "@/lib/prisma"
import PageHeader from "@/components/admin/PageHeader"
import SubscriptionsClient, { type SubscriptionRow } from "./SubscriptionsClient"

export const dynamic = "force-dynamic"

export default async function SubscriptionsPage() {
  const subscriptions = await prisma.subscription
    .findMany({
      include: { plan: { include: { product: { select: { name: true } } } } },
      orderBy: { nextOrderAt: "asc" },
      take: 300,
    })
    .catch(() => [])

  const userIds = Array.from(new Set(subscriptions.map((s) => s.userId)))
  const users = userIds.length
    ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, email: true } }).catch(() => [])
    : []
  const userById = new Map(users.map((u) => [u.id, u]))

  const rows: SubscriptionRow[] = subscriptions.map((s) => {
    const user = userById.get(s.userId)
    return {
      id: s.id,
      customerName: user?.name || null,
      customerEmail: user?.email || null,
      planName: s.plan.name,
      productName: s.plan.product?.name || null,
      intervalDays: s.plan.intervalDays,
      discountPct: Number(s.plan.discountPct),
      quantity: s.quantity,
      paymentMethod: s.paymentMethod,
      status: s.status,
      nextOrderAt: s.nextOrderAt.toISOString(),
    }
  })

  return (
    <div className="space-y-4">
      <PageHeader
        title="Subscriptions"
        description="Recurring product subscriptions across all customers. Pause, resume or cancel a subscription."
      />
      <SubscriptionsClient data={rows} />
    </div>
  )
}
