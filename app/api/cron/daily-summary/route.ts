import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireCronSecret } from "../_auth"
import { createAdminNotification } from "@/lib/adminNotifications"
import { getNotificationPrefs } from "@/lib/notificationPrefs"
import { sendAdminDailySummary } from "@/lib/email"
import { dhakaDayStart, fetchBreakdown, LOW_STOCK_MAX } from "@/lib/salesMetrics"
import { formatDate } from "@/lib/dhaka"

export const dynamic = "force-dynamic"

// GET /api/cron/daily-summary — scheduled 02:00 UTC (08:00 Dhaka) by Supabase pg_cron.
// Summarises YESTERDAY (Dhaka day) plus today's to-do counts: bell notification, browser push and an email.
export async function GET(req: Request) {
  const denied = requireCronSecret(req)
  if (denied) return denied

  const prefs = await getNotificationPrefs()
  if (prefs.daily_summary === false) return NextResponse.json({ skipped: true })

  const from = dhakaDayStart(1)
  const to = dhakaDayStart(0)
  const range = { createdAt: { gte: from, lt: to } }

  const [b, pending, lowStock, outOfStock] = await Promise.all([
    fetchBreakdown(range),
    prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED"] } } }),
    prisma.productVariant.count({ where: { stock: { gt: 0, lte: LOW_STOCK_MAX } } }),
    prisma.productVariant.count({ where: { stock: 0 } }),
  ])

  const dateLabel = formatDate(from)
  const tk = (n: number) => "৳" + Math.round(n).toLocaleString("en-US")
  const data = {
    dateLabel,
    placed: b.placed.count,
    placedValue: b.placed.value,
    delivered: b.delivered.count + b.partialSettled.count,
    netSales: b.netSales,
    pending,
    partialReview: b.partialReview.count,
    lowStock,
    outOfStock,
  }

  await createAdminNotification({
    type: "daily_summary",
    title: `Daily summary — ${dateLabel}`,
    message: `${data.placed} orders placed, ${tk(data.netSales)} net sales. ${pending} waiting for confirmation, ${lowStock} low stock.`,
    link: "/admin",
  })
  await sendAdminDailySummary(data).catch((err) => console.error("[daily-summary] email failed", err))

  return NextResponse.json({ ok: true, ...data })
}
