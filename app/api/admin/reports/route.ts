import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { subDays } from "date-fns"
import { requireAdmin } from "@/lib/adminAuth"

export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { searchParams } = new URL(req.url)
    const range = searchParams.get("range") || "30" // 7, 30, today, all
    
    let fromDate = new Date(0)
    const now = new Date()

    if (range === "today") {
      fromDate = new Date(now.setHours(0, 0, 0, 0))
    } else if (range === "7") {
      fromDate = subDays(now, 7)
    } else if (range === "30") {
      fromDate = subDays(now, 30)
    }

    const where = {
      createdAt: { gte: fromDate }
    }

    // Orders
    const orders = await prisma.order.findMany({
      where,
      select: {
        id: true,
        orderNumber: true,
        createdAt: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        total: true,
        shippingDivision: true,
        subtotal: true,
        discount: true,
        orderType: true,
        items: { include: { variant: { select: { costPrice: true } } } },
      },
    })

    // Exchange orders: a like-for-like swap (same product, other size/color) is
    // not a new sale. A different product or an extra item IS a sale. If the
    // returned item was restocked, its cost comes back off COGS.
    const exchangeSourceIds = orders.flatMap((o) =>
      o.orderType === "EXCHANGE" ? o.items.map((i) => i.exchangeReplacesItemId).filter((x): x is string => !!x) : []
    )
    const exchangeSources = exchangeSourceIds.length
      ? await prisma.orderItem.findMany({
          where: { id: { in: exchangeSourceIds } },
          select: { id: true, productId: true, variant: { select: { costPrice: true } } },
        })
      : []
    const sourceById = new Map(exchangeSources.map((x) => [x.id, x]))
    type ReportOrder = (typeof orders)[number]
    const saleLines = (o: ReportOrder) =>
      o.orderType !== "EXCHANGE"
        ? o.items
        : o.items.filter((i) => !i.exchangeReplacesItemId || sourceById.get(i.exchangeReplacesItemId)?.productId !== i.productId)
    const restockedCostBack = (o: ReportOrder) =>
      o.orderType !== "EXCHANGE"
        ? 0
        : o.items.reduce((sum, i) => {
            const src = i.exchangeReplacesItemId ? sourceById.get(i.exchangeReplacesItemId) : null
            if (!src || src.productId === i.productId || i.exchangeReturnStatus !== "RECEIVED_RESTOCKED") return sum
            return sum + Number(i.quantity) * Number(src.variant?.costPrice || 0)
          }, 0)

    // Exchange orders only carry the extra money (price difference + delivery),
    // so they count toward revenue but not as extra orders.
    const totalOrders = orders.filter((o) => o.orderType !== "EXCHANGE").length
    const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total), 0)
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

    // New Customers
    const newCustomers = await prisma.user.count({
      where: {
        role: "CUSTOMER",
        createdAt: { gte: fromDate },
      },
    })

    // Payment Method Pie Chart
    let bkash = 0, nagad = 0, cod = 0, ssl = 0
    orders.forEach((o) => {
      if (o.paymentMethod === "BKASH") bkash++
      else if (o.paymentMethod === "NAGAD") nagad++
      else if (o.paymentMethod === "SSLCOMMERZ") ssl++
      else cod++
    })
    const paymentData = [
      { name: "bKash", value: bkash },
      { name: "Nagad", value: nagad },
      { name: "COD", value: cod },
      { name: "Card/SSL", value: ssl },
    ].filter(d => d.value > 0)

    // Sales by Division
    const divisionMap: Record<string, { orders: number; revenue: number }> = {}
    orders.forEach((o) => {
      const div = o.shippingDivision || "Unknown"
      if (!divisionMap[div]) divisionMap[div] = { orders: 0, revenue: 0 }
      divisionMap[div].orders += 1
      divisionMap[div].revenue += Number(o.total)
    })
    const salesByDivision = Object.entries(divisionMap)
      .map(([division, stats]) => ({ division, ...stats }))
      .sort((a, b) => b.revenue - a.revenue)

    // Order Status Bar Chart
    const statusCounts: Record<string, number> = {}
    orders.forEach((o) => {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1
    })
    const statusData = Object.entries(statusCounts).map(([name, count]) => ({
      name,
      count,
    }))

    // Revenue Line Chart (Daily)
    const dailyRevenueMap: Record<string, number> = {}
    orders.forEach((o) => {
      const dateStr = o.createdAt.toISOString().split("T")[0]
      dailyRevenueMap[dateStr] = (dailyRevenueMap[dateStr] || 0) + Number(o.total)
    })
    const revenueData = Object.entries(dailyRevenueMap)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, revenue]) => ({ date, revenue }))

    // Top 10 Products
    const productStats: Record<string, { name: string; units: number; revenue: number }> = {}
    orders.forEach((o) => {
      saleLines(o).forEach((item) => {
        if (!productStats[item.productId]) {
          productStats[item.productId] = { name: item.productName, units: 0, revenue: 0 }
        }
        productStats[item.productId].units += item.quantity
        productStats[item.productId].revenue += Number(item.price) * item.quantity
      })
    })

    const topProducts = Object.values(productStats)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)

    // Export Data (Raw orders data for CSV)
    const exportData = orders.map(o => ({
      OrderNumber: o.orderNumber,
      Date: o.createdAt,
      Status: o.status,
      PaymentMethod: o.paymentMethod,
      PaymentStatus: o.paymentStatus,
      Total: Number(o.total),
    }))

    // ─── P&L ─────────────────────────────────────────────────────
    // COGS is matched to units actually sold (quantity * variant.costPrice),
    // not to purchase orders received in the window. Cancelled and returned
    // orders are not real sales and are excluded.
    const pnlOrders = orders.filter((o) => o.status !== "CANCELLED" && o.status !== "RETURNED")
    let netRevenue = 0
    let totalCOGS = 0
    for (const o of pnlOrders) {
      netRevenue += Math.max(0, Number(o.subtotal || 0) - Number(o.discount || 0))
      for (const item of saleLines(o)) {
        totalCOGS += Number(item.quantity) * Number(item.variant?.costPrice || 0)
      }
      totalCOGS -= restockedCostBack(o)
    }
    const grossProfit = netRevenue - totalCOGS
    const margin = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0

    const expenses = await prisma.expense.findMany({
      where: { date: { gte: fromDate } },
      select: { amount: true, category: true },
    })
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0)
    const netProfit = grossProfit - totalExpenses

    const expensesByCategory: Record<string, number> = {}
    expenses.forEach((e) => {
      expensesByCategory[e.category] = (expensesByCategory[e.category] || 0) + Number(e.amount)
    })

    return NextResponse.json({
      summary: {
        totalOrders,
        totalRevenue,
        averageOrderValue,
        newCustomers,
      },
      pnl: {
        revenue: netRevenue,
        cogs: totalCOGS,
        grossProfit,
        margin,
        expenses: totalExpenses,
        netProfit,
        expensesByCategory: Object.entries(expensesByCategory).map(([name, value]) => ({ name, value })),
      },
      paymentData,
      salesByDivision,
      statusData,
      revenueData,
      topProducts,
      exportData,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
