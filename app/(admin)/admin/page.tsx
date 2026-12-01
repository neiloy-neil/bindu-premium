import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PlusCircle, ShoppingCart, TrendingUp, TrendingDown, Users, AlertCircle, Clock, RefreshCw, Package, Tag, Star } from "lucide-react"
import Link from "next/link"
import prisma from "@/lib/prisma"
import RevenueChart from "@/components/admin/RevenueChart"
import DashboardCharts from "@/components/admin/DashboardCharts"
import PageHeader from "@/components/admin/PageHeader"
import { LOW_STOCK_MAX, dayKeys, dhakaDayStart, fetchBreakdown, fetchSaleLines, fetchSaleRows, revenueByDay, summarise, topProductsFrom, type SaleRow } from "@/lib/salesMetrics"

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  PROCESSING: "bg-purple-100 text-purple-800",
  SHIPPED: "bg-indigo-100 text-indigo-800",
  DELIVERED: "bg-green-100 text-green-800",
  PARTIALLY_DELIVERED: "bg-teal-100 text-teal-800",
  CANCELLED: "bg-red-100 text-red-800",
  RETURNED: "bg-orange-100 text-orange-800",
}

export default async function DashboardPage() {
  // Asia/Dhaka calendar days; all revenue figures come from lib/salesMetrics (same as Analytics & Reports)
  const today = dhakaDayStart(0)
  const sevenDaysAgo = dhakaDayStart(6)
  const thirtyDaysAgo = dhakaDayStart(29)
  const sixtyDaysAgo = dhakaDayStart(59)

  const [
    pendingOrders,
    customersTotal,
    newCustomersToday,
    lowStockCount,
    outOfStockCount,
    pendingReturns,
    saleRows,
    saleLines30,
    breakdown30,
    ordersToday,
    recentOrders,
    ordersByStatus,
    lowStockList,
    pendingReturnList,
  ] = await Promise.all([
    prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED"] } } }).catch(() => 0),
    prisma.user.count({ where: { role: "CUSTOMER" } }).catch(() => 0),
    prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: today } } }).catch(() => 0),
    prisma.productVariant.count({ where: { stock: { lte: LOW_STOCK_MAX, gt: 0 } } }).catch(() => 0),
    prisma.productVariant.count({ where: { stock: 0 } }).catch(() => 0),
    prisma.returnRequest.count({ where: { status: "PENDING" } }).catch(() => 0),
    fetchSaleRows({ createdAt: { gte: sixtyDaysAgo } }).catch(() => [] as SaleRow[]),
    fetchSaleLines({ createdAt: { gte: thirtyDaysAgo } }).catch(() => []),
    fetchBreakdown({ createdAt: { gte: thirtyDaysAgo } }).catch(() => null),
    // Orders placed today (not drafts / exchanges), whatever their status
    prisma.order.count({ where: { createdAt: { gte: today }, status: { not: "DRAFT" }, orderType: { not: "EXCHANGE" } } }).catch(() => 0),
    prisma.order.findMany({
      take: 8,
      where: { status: { not: "DRAFT" } },
      orderBy: { createdAt: "desc" },
      include: { user: true },
    }).catch(() => []),
    // Orders by status (30d, drafts excluded — they are quotes, not orders)
    prisma.order.groupBy({
      by: ["status"],
      where: { createdAt: { gte: thirtyDaysAgo }, status: { not: "DRAFT" } },
      _count: { id: true },
    }).catch(() => []),
    // Lowest-stock variants
    prisma.productVariant.findMany({
      where: { stock: { lte: LOW_STOCK_MAX } },
      orderBy: { stock: "asc" },
      take: 5,
      select: { id: true, size: true, color: true, stock: true, product: { select: { id: true, name: true } } },
    }).catch(() => []),
    // Pending returns
    prisma.returnRequest.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, reason: true, createdAt: true, order: { select: { orderNumber: true } } },
    }).catch(() => []),
  ])

  const rows30 = saleRows.filter((r) => r.createdAt >= thirtyDaysAgo)
  const rowsPrev = saleRows.filter((r) => r.createdAt < thirtyDaysAgo)
  const rows7 = saleRows.filter((r) => r.createdAt >= sevenDaysAgo)
  const rowsToday = saleRows.filter((r) => r.createdAt >= today)

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  const byDay = revenueByDay(rows7)
  const revenueByDayData = dayKeys(6).map(({ key, date }) => ({
    name: dayNames[new Date(date.getTime() + 6 * 3600 * 1000).getUTCDay()],
    total: byDay.get(key) ?? 0,
  }))

  const todaySummary = summarise(rowsToday)
  const cur = summarise(rows30)
  const prev = summarise(rowsPrev)
  const revenueToday = todaySummary.revenue
  const revenue30dTotal = cur.revenue
  const aov = Math.round(cur.aov)
  const orderCount30d = cur.orders
  const pct = (c: number, p: number) => (p > 0 ? Math.round(((c - p) / p) * 100) : null)
  const revenueDelta = pct(cur.revenue, prev.revenue)
  const ordersDelta = pct(cur.orders, prev.orders)

  const topProductsData = topProductsFrom(saleLines30, 5).map((p) => ({ name: p.name, revenue: p.revenue, units: p.units }))

  const statusData = ordersByStatus.map((s: any) => ({ name: s.status, value: s._count.id }))
  const payMap = new Map<string, { count: number; revenue: number }>()
  for (const r of rows30) {
    const e = payMap.get(r.paymentMethod) ?? { count: 0, revenue: 0 }
    if (!r.isExchange) e.count += 1
    e.revenue += r.revenue
    payMap.set(r.paymentMethod, e)
  }
  const paymentData = [...payMap.entries()].map(([method, v]) => ({ method, count: v.count, revenue: v.revenue }))

  return (
    <div className="space-y-4">
      <PageHeader
        title="Dashboard"
        description={new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/orders/new">
              <Button variant="outline" size="sm" className="gap-1.5">
                <ShoppingCart className="h-4 w-4" /> New Order
              </Button>
            </Link>
            <Link href="/admin/products/new">
              <Button size="sm" className="gap-1.5">
                <PlusCircle className="h-4 w-4" /> Add Product
              </Button>
            </Link>
          </div>
        }
      />

      {/* Quick jump */}
      <div className="flex flex-wrap gap-2">
        {[
          { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
          { href: "/admin/products", label: "Products", icon: Package },
          { href: "/admin/inventory", label: "Inventory", icon: AlertCircle },
          { href: "/admin/coupons", label: "Coupons", icon: Tag },
          { href: "/admin/reviews", label: "Reviews", icon: Star },
          { href: "/admin/customers", label: "Customers", icon: Users },
        ].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors">
            <Icon className="h-3.5 w-3.5" /> {label}
          </Link>
        ))}
      </div>

      {/* Alert banners */}
      {(pendingOrders > 0 || lowStockCount > 0 || pendingReturns > 0) && (
        <div className="flex flex-wrap gap-3">
          {pendingOrders > 0 && (
            <Link href="/admin/orders" className="flex items-center gap-2 rounded-lg border border-yellow-200 bg-yellow-50 px-4 py-2.5 text-sm font-medium text-yellow-800 hover:bg-yellow-100 transition-colors">
              <Clock className="h-4 w-4" />
              {pendingOrders} order{pendingOrders !== 1 ? "s" : ""} awaiting confirmation
            </Link>
          )}
          {lowStockCount > 0 && (
            <Link href="/admin/inventory" className="flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-medium text-orange-800 hover:bg-orange-100 transition-colors">
              <Package className="h-4 w-4" />
              {lowStockCount} variant{lowStockCount !== 1 ? "s" : ""} low on stock
            </Link>
          )}
          {pendingReturns > 0 && (
            <Link href="/admin/returns" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800 hover:bg-red-100 transition-colors">
              <RefreshCw className="h-4 w-4" />
              {pendingReturns} return{pendingReturns !== 1 ? "s" : ""} to review
            </Link>
          )}
        </div>
      )}

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard title="Today's Net Sales" value={`৳${Math.round(revenueToday).toLocaleString()}`} icon={TrendingUp}
          sub={`৳${Math.round(revenue30dTotal).toLocaleString()} last 30 days`} delta={revenueDelta} />
        <KpiCard title="Orders Today" value={String(ordersToday)} icon={ShoppingCart}
          sub={pendingOrders > 0 ? `${pendingOrders} pending confirmation` : "All confirmed"} highlight={pendingOrders > 0} />
        <KpiCard title="Avg. Delivered Order" value={aov > 0 ? `৳${aov.toLocaleString()}` : "—"} icon={TrendingUp}
          sub={`${orderCount30d} delivered orders last 30 days`} delta={ordersDelta} />
        <KpiCard title="Customers" value={customersTotal.toLocaleString()} icon={Users}
          sub={newCustomersToday > 0 ? `+${newCustomersToday} new today` : "No new today"} />
        <KpiCard title="Stock Alerts" value={String(lowStockCount + outOfStockCount)} icon={AlertCircle}
          sub={outOfStockCount > 0 ? `${outOfStockCount} out of stock` : "No stockouts"} highlight={outOfStockCount > 0} />
      </div>

      {breakdown30 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Pipeline", line: breakdown30.pipeline, hint: "Pending → shipped, not sales yet" },
            { label: "Partial deliveries", line: { count: breakdown30.partialSettled.count + breakdown30.partialReview.count, value: breakdown30.partialSettled.value + breakdown30.partialReview.value }, hint: `${breakdown30.partialReview.count} awaiting review` },
            { label: "Cancelled", line: breakdown30.cancelled, hint: "Not sales" },
            { label: "Returned", line: breakdown30.returned, hint: "Not sales" },
          ].map((b) => (
            <Link key={b.label} href="/admin/reports" className="rounded-lg border bg-white p-3 hover:bg-muted/40 transition-colors">
              <p className="text-xs text-muted-foreground">{b.label} · last 30 days</p>
              <p className="text-lg font-bold">{b.line.count} <span className="text-sm font-medium text-muted-foreground">· ৳{Math.round(b.line.value).toLocaleString()}</span></p>
              <p className="text-[11px] text-muted-foreground">{b.hint}</p>
            </Link>
          ))}
        </div>
      )}

      {/* Charts + recent orders */}
      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="min-w-0 lg:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue — Last 7 Days</CardTitle>
            <p className="text-xs text-muted-foreground">Delivered orders only (items minus discount, no delivery charge).</p>
          </CardHeader>
          <CardContent className="pl-2">
            <RevenueChart data={revenueByDayData} />
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-3">
          <CardHeader className="pb-2 flex flex-wrap gap-2 flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Orders</CardTitle>
            <Link href="/admin/orders" className="text-xs text-muted-foreground hover:text-foreground transition-colors">View all →</Link>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Order</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right pr-6">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-8">No orders yet</TableCell>
                  </TableRow>
                )}
                {recentOrders.map((order: any) => (
                  <TableRow key={order.id}>
                    <TableCell className="pl-6">
                      <Link href={`/admin/orders/${order.id}`} className="font-medium text-sm hover:underline">{order.orderNumber}</Link>
                      <p className="text-xs text-muted-foreground">{order.user?.name || order.shippingName || "Guest"}</p>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${STATUS_COLORS[order.status] || "bg-muted text-muted-foreground"}`}>
                        {order.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right pr-6 text-sm font-medium">৳{Number(order.total).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Low stock + pending returns */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader className="pb-2 flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">Low Stock</CardTitle>
            <Link href="/admin/inventory" className="text-xs text-muted-foreground hover:text-foreground">View all →</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {lowStockList.length === 0 && <p className="text-sm text-muted-foreground">Nothing running low.</p>}
            {lowStockList.map((v: any) => (
              <div key={v.id} className="flex items-center justify-between gap-3 text-sm">
                <Link href={`/admin/products/${v.product.id}`} className="min-w-0 truncate hover:underline">
                  {v.product.name} <span className="text-muted-foreground">· {v.size} / {v.color}</span>
                </Link>
                <Badge variant={v.stock === 0 ? "destructive" : "secondary"}>{v.stock === 0 ? "Out" : `${v.stock} left`}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader className="pb-2 flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">Pending Returns</CardTitle>
            <Link href="/admin/returns" className="text-xs text-muted-foreground hover:text-foreground">View all →</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingReturnList.length === 0 && <p className="text-sm text-muted-foreground">No pending returns.</p>}
            {pendingReturnList.map((r: any) => (
              <div key={r.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{r.order?.orderNumber} <span className="text-muted-foreground">· {String(r.reason).replace(/_/g, " ").toLowerCase()}</span></span>
                <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Bottom row: top products + order status + payment split */}
      <DashboardCharts
        topProducts={topProductsData}
        statusData={statusData}
        paymentData={paymentData}
      />
    </div>
  )
}

function KpiCard({ title, value, icon: Icon, sub, highlight, delta }: {
  title: string; value: string; icon: any; sub: string; highlight?: boolean; delta?: number | null
}) {
  return (
    <Card className={highlight ? "border-orange-200 bg-orange-50/50" : ""}>
      <CardHeader className="flex flex-wrap gap-2 flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className={`h-4 w-4 ${highlight ? "text-orange-500" : "text-muted-foreground"}`} />
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${highlight ? "text-orange-600" : ""}`}>{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{sub}</p>
        {delta != null && (
          <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${delta >= 0 ? "text-green-600" : "text-red-600"}`}>
            {delta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {delta >= 0 ? "+" : ""}{delta}% vs previous 30 days
          </p>
        )}
      </CardContent>
    </Card>
  )
}
