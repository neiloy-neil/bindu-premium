import prisma from "@/lib/prisma"
import { Card, CardContent } from "@/components/ui/card"
import PageHeader from "@/components/admin/PageHeader"
import { FilterTabs } from "@/components/admin/FilterTabs"
import ShippingLabelsClient, { type LabelRow, type PendingOrderRow } from "./ShippingLabelsClient"

export const dynamic = "force-dynamic"

export default async function ShippingLabelsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const tab = (await searchParams).tab === "create" ? "create" : "labels"

  const rawLabels = await prisma.shippingLabel.findMany({ orderBy: { createdAt: "desc" }, take: 200 }).catch(() => [])
  const labelledOrderIds = rawLabels.map((l) => l.orderId)

  const orderSelect = {
    id: true,
    orderNumber: true,
    shippingName: true,
    shippingPhone: true,
    shippingDistrict: true,
    total: true,
    paymentMethod: true,
  } as const

  const [labelOrders, pendingOrders] = await Promise.all([
    labelledOrderIds.length
      ? prisma.order.findMany({ where: { id: { in: labelledOrderIds } }, select: orderSelect }).catch(() => [])
      : Promise.resolve([]),
    prisma.order
      .findMany({
        where: {
          status: { in: ["CONFIRMED", "PACKED"] },
          ...(labelledOrderIds.length ? { id: { notIn: labelledOrderIds } } : {}),
        },
        select: orderSelect,
        orderBy: { createdAt: "desc" },
        take: 100,
      })
      .catch(() => []),
  ])

  const orderMap = new Map(labelOrders.map((o) => [o.id, o]))

  const labels: LabelRow[] = rawLabels.map((l) => {
    const o = orderMap.get(l.orderId)
    return {
      id: l.id,
      courier: l.courier,
      consignmentId: l.consignmentId,
      trackingCode: l.trackingCode,
      status: l.status,
      createdAt: l.createdAt.toISOString(),
      orderNumber: o?.orderNumber ?? null,
      recipient: o?.shippingName ?? null,
    }
  })

  const pending: PendingOrderRow[] = pendingOrders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    recipient: o.shippingName,
    phone: o.shippingPhone,
    district: o.shippingDistrict,
    cod: o.paymentMethod === "COD" ? Number(o.total) : null,
  }))

  const tabs = [
    { label: "All labels", value: "labels", href: "/admin/shipping-labels", count: labels.length },
    { label: "Create label", value: "create", href: "/admin/shipping-labels?tab=create", count: pending.length },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shipping Labels"
        description="Create courier labels for confirmed orders and track each parcel. Steadfast labels are submitted automatically when its API keys are saved in Settings."
      />
      <FilterTabs tabs={tabs} activeValue={tab} />
      <Card>
        <CardContent className="p-0">
          <ShippingLabelsClient tab={tab} labels={labels} pendingOrders={pending} />
        </CardContent>
      </Card>
    </div>
  )
}
