import prisma from "@/lib/prisma"
import { DispatchClient } from "./DispatchClient"
import PageHeader from "@/components/admin/PageHeader"

export default async function DispatchAdminPage() {
  // Real data only. COGS = cost price of each variant x quantity (no estimated margins).
  const rawOrders = await prisma.order
    .findMany({
      take: 50,
      where: { status: { notIn: ["DRAFT"] } },
      orderBy: { createdAt: "desc" },
      include: { items: { include: { variant: { select: { costPrice: true } } } }, delivery: true },
    })
    .catch(() => [])

  const orders = rawOrders.map((o) => {
    const items = o.items.map((it) => ({
      id: it.id,
      productName: it.productName,
      size: it.size,
      quantity: it.quantity,
      price: Number(it.price),
      cogs: Number(it.variant?.costPrice ?? 0) * (it.deliveredQuantity ?? it.quantity),
    }))
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      createdAt: o.createdAt.toISOString(),
      status: o.status,
      shippingName: o.shippingName,
      shippingPhone: o.shippingPhone,
      shippingAddress: o.shippingAddress,
      shippingArea: o.shippingArea,
      shippingDistrict: o.shippingDistrict,
      shippingDivision: o.shippingDivision,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      total: Number(o.total),
      // Dispatch is about parcels in flight, so this is the ITEM VALUE of live orders (not Net Sales, which is delivered-only)
      revenue: ["CANCELLED", "RETURNED"].includes(o.status) ? 0 : Math.max(0, Number(o.subtotal) - Number(o.discount)),
      cogs: ["CANCELLED", "RETURNED"].includes(o.status) ? 0 : items.reduce((s, i) => s + i.cogs, 0),
      items,
      delivery: o.delivery
        ? {
            consignmentId: o.delivery.consignmentId || undefined,
            trackingCode: o.delivery.trackingCode || undefined,
            status: o.delivery.status,
          }
        : null,
    }
  })

  return (
    <div className="p-0 sm:p-2 md:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-300">
      <DispatchClient initialOrders={orders} />
    </div>
  )
}
