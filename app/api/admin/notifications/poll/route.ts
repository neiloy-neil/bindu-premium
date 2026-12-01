import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { LOW_STOCK_MAX } from "@/lib/salesMetrics"

export const dynamic = "force-dynamic"

// Lightweight poll used by the bell every ~30s (no reminders / side effects, unlike the full payload).
export async function GET() {
  const { session, error } = await requireAdmin()
  if (error) return error
  const [pendingOrders, lowStock, pendingReturns, notifications] = await Promise.all([
    prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED"] } } }),
    prisma.productVariant.count({ where: { stock: { lte: LOW_STOCK_MAX, gt: 0 } } }),
    prisma.returnRequest.count({ where: { status: "PENDING" } }),
    prisma.adminNotification.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
  ])
  const adminId = session!.user.id
  return NextResponse.json({
    pendingOrders,
    lowStock,
    pendingReturns,
    unreadCount: notifications.filter((n) => !n.readBy.includes(adminId)).length,
    notifications: notifications.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      link: n.link,
      createdAt: n.createdAt,
      read: n.readBy.includes(adminId),
    })),
  })
}
