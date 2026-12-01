import prisma from "@/lib/prisma"
import { serialize } from "@/lib/utils"
import { notFound } from "next/navigation"
import OrderDetailsClient from "@/components/admin/OrderDetailsClient"
import { getCustomerRiskBatch } from "@/lib/customerRisk"

export const dynamic = "force-dynamic"

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = await prisma.order
    .findUnique({
      where: { id },
      include: {
        user: true,
        address: true,
        coupon: true,
        items: {
          include: {
            product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
          },
        },
        payment: true,
        delivery: true,
        statusLogs: { orderBy: { createdAt: "desc" } },
      },
    })
    .catch(() => null)

  if (!order) {
    notFound()
  }

  // Store-history risk only (local DB query). The live courier / fraud-network lookup is a paid
  // API call, so it only runs when the admin clicks "Fraud check" in the page.
  const riskMap = await getCustomerRiskBatch([order.shippingPhone]).catch(() => new Map())
  const risk = riskMap.get(order.shippingPhone.trim()) ?? null

  return (
    <div className="mx-auto max-w-7xl w-full">
      <OrderDetailsClient initialOrder={serialize(order)} customerRisk={risk} />
    </div>
  )
}
