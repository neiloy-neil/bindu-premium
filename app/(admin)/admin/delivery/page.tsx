import Link from "next/link"
import { AlertTriangle } from "lucide-react"
import prisma from "@/lib/prisma"
import { getSteadfastConfig } from "@/lib/steadfast"
import { fetchSaleRows, fulfilmentBucket } from "@/lib/salesMetrics"
import PageHeader from "@/components/admin/PageHeader"
import { DeliveryClient } from "./DeliveryClient"

export const dynamic = "force-dynamic"

export default async function DeliveryPage({
  searchParams,
}: {
  searchParams: Promise<{ courier?: string; status?: string }>
}) {
  const params = await searchParams
  const courier = params.courier || undefined
  const status = params.status || undefined

  // One state per parcel = order status + courier status (lib/salesMetrics), so this page always agrees
  // with Orders, Dispatch, Dashboard and Reports. Stats cover ALL parcels, not just this month.
  const [allDeliveries, config] = await Promise.all([
    prisma.delivery
      .findMany({
        include: { order: { include: { user: true } } },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => [] as any[]),
    getSteadfastConfig(),
  ])
  const isConfigured = Boolean(config.apiKey && config.secretKey)

  const saleRows = await fetchSaleRows({ id: { in: allDeliveries.map((d: any) => d.orderId) } }).catch(() => [])
  const revenueById = new Map(saleRows.map((r) => [r.id, r.revenue]))

  const withBucket = allDeliveries.map((d: any) => ({
    d,
    bucket: fulfilmentBucket(d.order?.status ?? "PENDING", d.status),
  }))

  const bucketStats: Record<string, { count: number; value: number }> = {}
  for (const { d, bucket } of withBucket) {
    const e = (bucketStats[bucket] ??= { count: 0, value: 0 })
    e.count += 1
    // Delivered / partial = Net Sales (same as Reports); everything else = item value (after discount, no delivery charge)
    e.value +=
      bucket === "DELIVERED" || bucket === "PARTIAL"
        ? revenueById.get(d.orderId) ?? 0
        : Math.max(0, Number(d.order?.subtotal ?? 0) - Number(d.order?.discount ?? 0))
  }
  const g = (k: string) => bucketStats[k] ?? { count: 0, value: 0 }
  const stats = {
    totalSent: allDeliveries.length,
    awaiting: g("AWAITING").count,
    awaitingValue: g("AWAITING").value,
    inTransit: g("IN_TRANSIT").count,
    inTransitValue: g("IN_TRANSIT").value,
    delivered: g("DELIVERED").count,
    deliveredValue: g("DELIVERED").value,
    partial: g("PARTIAL").count,
    partialValue: g("PARTIAL").value,
    failed: g("FAILED").count,
    failedValue: g("FAILED").value,
    cancelled: g("CANCELLED").count,
    cancelledValue: g("CANCELLED").value,
  }

  // Orders and courier records that disagree (e.g. order Shipped but courier still Pending, or courier
  // Delivered but order not) — these are the parcels that make the numbers look off.
  const disagreements = allDeliveries.filter((d: any) => {
    const os = d.order?.status
    if (!os) return false
    if (d.status === "DELIVERED" && !["DELIVERED", "PARTIALLY_DELIVERED"].includes(os)) return true
    if (os === "DELIVERED" && d.status !== "DELIVERED") return true
    if (os === "SHIPPED" && d.status === "PENDING") return true
    return false
  }).length

  const formattedData = withBucket
    .filter(({ d, bucket }) => (!courier || d.courier === courier) && (!status || bucket === status))
    .slice(0, 300)
    .map(({ d, bucket }) => ({
      id: d.id,
      orderId: d.orderId,
      orderNumber: d.order?.orderNumber ?? "",
      customerName: d.order?.shippingName || d.order?.user?.name || "Guest",
      shippingPhone: d.order?.shippingPhone ?? null,
      courier: d.courier,
      consignmentId: d.consignmentId,
      trackingCode: d.trackingCode,
      status: bucket,
      courierStatus: d.status,
      createdAt: d.createdAt.toISOString(),
    }))

  return (
    <div className="space-y-4">
      <PageHeader title="Delivery Management" />

      {!isConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Packzy / Steadfast is not configured</p>
            <p className="mt-0.5 text-xs">
              Add the Steadfast/Packzy API Key and Secret Key in{" "}
              <Link href="/admin/settings" className="font-semibold underline">
                Settings → Shipping
              </Link>{" "}
              to enable balance, payouts, pickups, returns and live tracking.
            </p>
          </div>
        </div>
      )}

      <DeliveryClient data={formattedData} stats={stats} isConfigured={isConfigured} disagreements={disagreements} />
    </div>
  )
}
