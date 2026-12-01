import Link from "next/link"
import { Download, PlusCircle, ShoppingCart, Clock, Truck, TrendingUp, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import prisma from "@/lib/prisma"
import OrdersFilters from "./OrdersFilters"
import OrdersBulkClient from "./OrdersBulkClient"
import AdminPagination from "@/components/admin/AdminPagination"
import { getCustomerRiskBatch } from "@/lib/customerRisk"
import { serialize } from "@/lib/utils"
import { fetchSaleRows, summarise } from "@/lib/salesMetrics"

export const dynamic = "force-dynamic"

const STATUSES = ["DRAFT", "PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "PARTIALLY_DELIVERED", "CANCELLED", "RETURNED"]
const PAYMENT_METHODS = ["COD", "BKASH", "NAGAD", "SSLCOMMERZ", "UDDOKTAPAY"]
const COURIERS = ["STEADFAST", "PATHAO", "SELF"]

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string
    status?: string
    paymentMethod?: string
    courier?: string
    type?: string
    page?: string
    limit?: string
  }>
}) {
  const params = await searchParams
  const search = (params.search || "").trim()
  // Enum columns reject unknown values, so only accept known ones from the URL
  const status = STATUSES.includes(params.status || "") ? params.status! : ""
  const paymentMethod = PAYMENT_METHODS.includes(params.paymentMethod || "") ? params.paymentMethod! : ""
  const courier = COURIERS.includes(params.courier || "") ? params.courier! : ""
  const type = ["exchange", "awaiting-return", "refund-owed"].includes(params.type || "") ? params.type! : ""
  const page = Math.max(1, parseInt(params.page || "1", 10) || 1)
  const limit = Math.max(10, Math.min(100, parseInt(params.limit || "20", 10) || 20))
  const skip = (page - 1) * limit

  const where: any = {
    ...(search
      ? {
          OR: [
            { orderNumber: { contains: search, mode: "insensitive" } },
            { shippingName: { contains: search, mode: "insensitive" } },
            { shippingPhone: { contains: search, mode: "insensitive" } },
            { shippingArea: { contains: search, mode: "insensitive" } },
            { shippingDistrict: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
    // Draft quotes live on their own tab so they never inflate the main order list
    status: status ? status : { not: "DRAFT" },
    ...(paymentMethod ? { paymentMethod } : {}),
    ...(courier ? { delivery: { is: { courier } } } : {}),
    ...(type === "exchange" ? { orderType: "EXCHANGE" } : {}),
    ...(type === "awaiting-return"
      ? { orderType: "EXCHANGE", exchangeReturnStatus: "PENDING_PICKUP", status: { notIn: ["CANCELLED", "DRAFT"] } }
      : {}),
    ...(type === "refund-owed"
      ? { orderType: "EXCHANGE", exchangeRefundAmount: { gt: 0 }, exchangeRefundPaidAt: null, status: { notIn: ["CANCELLED", "DRAFT"] } }
      : {}),
  }

  const [orders, totalFiltered, totalAll, pendingCount, fulfilmentCount, deliveredCount, cancelledCount, revenue, statusGroups] =
    await Promise.all([
      prisma.order
        .findMany({
          where,
          include: {
            user: { select: { name: true, email: true } },
            items: { take: 3, select: { productName: true, size: true, color: true, quantity: true, price: true } },
            delivery: true,
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        })
        .catch(() => []),
      prisma.order.count({ where }).catch(() => 0),
      prisma.order.count({ where: { status: { not: "DRAFT" } } }).catch(() => 0),
      prisma.order.count({ where: { status: "PENDING" } }).catch(() => 0),
      prisma.order.count({ where: { status: { in: ["CONFIRMED", "PACKED", "SHIPPED"] } } }).catch(() => 0),
      prisma.order.count({ where: { status: { in: ["DELIVERED", "PARTIALLY_DELIVERED"] } } }).catch(() => 0),
      prisma.order.count({ where: { status: { in: ["CANCELLED", "RETURNED"] } } }).catch(() => 0),
      fetchSaleRows(where).catch(() => []),
      prisma.order.groupBy({ by: ["status"], _count: { _all: true } }).catch(() => []),
    ])

  const statusCounts: Record<string, number> = { ALL: totalAll }
  statusGroups.forEach((g: any) => {
    statusCounts[g.status] = g._count._all
  })

  // Local store-history risk only; live courier lookups are on-demand from the order row / page
  const riskMap = await getCustomerRiskBatch(orders.map((o: any) => o.shippingPhone)).catch(() => new Map())
  const riskByPhone = Object.fromEntries(riskMap)

  const totalPages = Math.ceil(totalFiltered / limit) || 1
  // Net Sales of the matching orders (delivered only — same definition as Dashboard & Reports)
  const totalValue = summarise(revenue).revenue

  const kpis = [
    { label: "Pending review", value: pendingCount, hint: "Needs confirmation", icon: Clock, tone: "text-amber-600 bg-amber-50 border-amber-200" },
    { label: "In fulfilment", value: fulfilmentCount, hint: "Confirmed · packed · in transit", icon: Truck, tone: "text-blue-600 bg-blue-50 border-blue-200" },
    { label: "Delivered", value: deliveredCount, hint: "Delivered + partially delivered", icon: ShoppingCart, tone: "text-emerald-600 bg-emerald-50 border-emerald-200" },
    { label: "Cancelled / returned", value: cancelledCount, hint: "Unfulfilled", icon: AlertTriangle, tone: "text-rose-600 bg-rose-50 border-rose-200" },
  ]

  return (
    <div className="space-y-6 w-full pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-bindu-navy">Orders</h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-bindu-light-grey text-bindu-text-muted border border-bindu-border-grey">
              {totalAll.toLocaleString()} total
            </span>
          </div>
          <p className="text-xs text-bindu-text-muted mt-0.5">Review orders, dispatch to couriers, print slips and update delivery status</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href={`/api/admin/orders/export${status ? `?status=${status}` : ""}`}>
            <Button variant="outline" size="sm" className="h-9 px-3 text-xs gap-1.5">
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          </a>
          <Link href="/admin/orders/new">
            <Button size="sm" className="h-9 px-3.5 text-xs gap-1.5 bg-bindu-orange hover:bg-bindu-navy text-white font-semibold">
              <PlusCircle className="h-3.5 w-3.5" /> Create order
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-2xl border border-bindu-border-grey p-3 sm:p-4 shadow-sm flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-bindu-text-muted">{k.label}</p>
              <p className="text-2xl font-bold tracking-tight text-bindu-navy font-mono mt-1">{k.value.toLocaleString()}</p>
              <p className="text-[11px] text-bindu-text-muted mt-0.5">{k.hint}</p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${k.tone}`}>
              <k.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
        <div className="bg-white rounded-2xl border border-bindu-navy/20 p-3 sm:p-4 shadow-sm flex items-center justify-between gap-3 col-span-2 lg:col-span-1">
          <div className="min-w-0">
            <p className="text-xs font-medium text-bindu-navy">Net Sales (filtered)</p>
            <p className="text-2xl font-bold tracking-tight text-bindu-navy font-mono mt-1">৳{Math.round(totalValue).toLocaleString()}</p>
            <p className="text-[11px] text-bindu-text-muted mt-0.5">{totalFiltered.toLocaleString()} matching · net sales = delivered only</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-bindu-navy text-white flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-bindu-border-grey bg-white shadow-sm overflow-hidden">
        <OrdersFilters
          currentSearch={search}
          currentStatus={status}
          currentPayment={paymentMethod}
          currentCourier={courier}
          currentType={type}
          statusCounts={statusCounts}
        />
        <OrdersBulkClient
          key={`orders-${page}-${limit}-${search}-${status}-${paymentMethod}-${courier}-${type}`}
          orders={serialize(orders) as any}
          riskByPhone={riskByPhone}
        />
        <AdminPagination page={page} totalPages={totalPages} basePath="/admin/orders" />
      </div>
    </div>
  )
}
