import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { getCourierCostFromPayouts } from "@/lib/steadfast"
import {
  cogsOf,
  dhakaDayKey,
  dhakaDayStart,
  fetchBreakdown,
  fetchSaleLines,
  fetchSaleRows,
  rangeStart,
  REVENUE_NOTE,
  summarise,
  topProductsFrom,
} from "@/lib/salesMetrics"

// All numbers come from lib/salesMetrics so Reports, Dashboard and Analytics always agree.
export async function GET(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { searchParams } = new URL(req.url)
    const range = searchParams.get("range") || "30" // today, 7, 30, all
    const fromDate = rangeStart(range)
    const createdIn = { createdAt: { gte: fromDate } }

    const [rows, lines, allOrders, newCustomers, expenses, breakdown, courier] = await Promise.all([
      fetchSaleRows(createdIn),
      fetchSaleLines(createdIn),
      // Every non-draft order, for the status chart and CSV export (cancelled / returned stay visible there)
      prisma.order.findMany({
        where: { ...createdIn, status: { not: "DRAFT" } },
        select: { orderNumber: true, createdAt: true, status: true, paymentMethod: true, paymentStatus: true, total: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.count({ where: { role: "CUSTOMER", ...createdIn } }),
      prisma.expense.findMany({ where: { date: { gte: fromDate } }, select: { amount: true, category: true } }),
      fetchBreakdown(createdIn),
      // Courier fee = what Steadfast kept from the payouts made in this period (amount - total)
      getCourierCostFromPayouts(fromDate, dhakaDayStart(-1)).catch(() => null),
    ])
    const courierFees = courier?.cost ?? 0
    const courierPayouts = courier?.payouts ?? 0

    const { revenue: totalRevenue, orders: totalOrders, aov: averageOrderValue } = summarise(rows)

    // Payment method split — sales only (same population as revenue)
    const payCounts: Record<string, number> = { bKash: 0, Nagad: 0, COD: 0, "Card/SSL": 0 }
    for (const r of rows) {
      if (r.isExchange) continue
      if (r.paymentMethod === "BKASH") payCounts.bKash++
      else if (r.paymentMethod === "NAGAD") payCounts.Nagad++
      else if (r.paymentMethod === "SSLCOMMERZ") payCounts["Card/SSL"]++
      else payCounts.COD++
    }
    const paymentData = Object.entries(payCounts)
      .map(([name, value]) => ({ name, value }))
      .filter((d) => d.value > 0)

    // Sales by division
    const divisionMap: Record<string, { orders: number; revenue: number }> = {}
    for (const r of rows) {
      const div = r.shippingDivision || "Unknown"
      divisionMap[div] ??= { orders: 0, revenue: 0 }
      if (!r.isExchange) divisionMap[div].orders += 1
      divisionMap[div].revenue += r.revenue
    }
    const salesByDivision = Object.entries(divisionMap)
      .map(([division, stats]) => ({ division, ...stats }))
      .sort((a, b) => b.revenue - a.revenue)

    // Order status chart — every non-draft order in range
    const statusCounts: Record<string, number> = {}
    for (const o of allOrders) statusCounts[o.status] = (statusCounts[o.status] || 0) + 1
    const statusData = Object.entries(statusCounts).map(([name, count]) => ({ name, count }))

    // Daily revenue (Dhaka days)
    const daily: Record<string, number> = {}
    for (const r of rows) {
      const k = dhakaDayKey(r.createdAt)
      daily[k] = (daily[k] || 0) + r.revenue
    }
    const revenueData = Object.entries(daily)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, revenue]) => ({ date, revenue }))

    // Top products: list price x units kept
    const topProducts = topProductsFrom(lines, 10).map((p) => ({ name: p.name, units: p.units, revenue: p.revenue }))

    const exportData = allOrders.map((o) => ({
      OrderNumber: o.orderNumber,
      Date: o.createdAt,
      Status: o.status,
      PaymentMethod: o.paymentMethod,
      PaymentStatus: o.paymentStatus,
      Total: Number(o.total),
    }))

    // P&L — same sale rows, so "Net product revenue + delivery & gift wrap = Revenue" reconciles exactly
    const netProductRevenue = rows.reduce((s, r) => s + r.netProduct, 0)
    const totalCOGS = cogsOf(lines)
    const grossProfit = netProductRevenue - totalCOGS
    const margin = netProductRevenue > 0 ? (grossProfit / netProductRevenue) * 100 : 0

    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0)
    const netProfit = grossProfit - courierFees - totalExpenses
    const expensesByCategory: Record<string, number> = {}
    for (const e of expenses) expensesByCategory[e.category] = (expensesByCategory[e.category] || 0) + Number(e.amount)

    return NextResponse.json({
      note: REVENUE_NOTE,
      summary: { totalOrders, totalRevenue, averageOrderValue, newCustomers, ordersPlaced: breakdown.placed.count },
      breakdown,
      pnl: {
        revenue: netProductRevenue,
        cogs: totalCOGS,
        courierFees,
        courierPayouts,
        courierAvailable: courier != null,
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
