import prisma from "@/lib/prisma"
import PageHeader from "@/components/admin/PageHeader"
import { serialize } from "@/lib/utils"
import WhatsAppQueueClient from "./WhatsAppQueueClient"
import { dhakaDayStart } from "@/lib/salesMetrics"

export const dynamic = "force-dynamic"

export default async function WhatsAppQueuePage() {
  const since = dhakaDayStart(30)
  const orders = await prisma.order
    .findMany({
      where: { createdAt: { gte: since }, status: { notIn: ["DRAFT", "CANCELLED", "RETURNED"] } },
      orderBy: { createdAt: "desc" },
      take: 400,
      select: {
        id: true,
        orderNumber: true,
        shippingName: true,
        shippingPhone: true,
        shippingArea: true,
        total: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        partialCollectedAmount: true,
        tags: true,
        createdAt: true,
        delivery: { select: { trackingCode: true, consignmentId: true } },
        items: { select: { productName: true, size: true, color: true, quantity: true } },
      },
    })
    .catch(() => [])

  return (
    <div className="space-y-4">
      <PageHeader
        title="WhatsApp Queue"
        description="Customers to message today. One tap opens WhatsApp with the message ready; the order is marked as sent. No API needed."
      />
      <WhatsAppQueueClient orders={serialize(orders) as any} />
    </div>
  )
}
