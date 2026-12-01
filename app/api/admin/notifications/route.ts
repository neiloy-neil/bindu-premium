import { retryPendingPartials } from "@/lib/partialDelivery"
import { LOW_STOCK_MAX } from "@/lib/salesMetrics"
import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { raiseExchangeReminders } from "@/lib/exchangeReminders"
import {
  notificationHistory,
  sendNotification,
  generateNotificationMessage,
  NotificationType
} from "@/lib/notifications/engine"

// GET: one payload for every admin notification surface
//  - pendingOrders / lowStock / pendingReturns  → topbar alert counts
//  - notifications / unreadCount                → notification-center bell (per-admin read state)
//  - logs / preview                             → SMS & WhatsApp console
export async function GET(request: NextRequest) {
  const { session, error } = await requireAdmin()
  if (error) return error

  const { searchParams } = new URL(request.url)
  const type = (searchParams.get("type") as NotificationType) || "ORDER_CONFIRMED"

  await raiseExchangeReminders()
  // Settle partial deliveries whose Steadfast payout has appeared (throttled to ~30 min).
  retryPendingPartials().catch(() => {})

  const [pendingOrders, lowStock, pendingReturns, notifications] = await Promise.all([
    prisma.order.count({ where: { status: { in: ["PENDING", "CONFIRMED"] } } }),
    prisma.productVariant.count({ where: { stock: { lte: LOW_STOCK_MAX, gt: 0 } } }),
    prisma.returnRequest.count({ where: { status: "PENDING" } }),
    prisma.adminNotification.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
  ])

  const adminId = session!.user.id
  const unreadCount = notifications.filter((n) => !n.readBy.includes(adminId)).length

  const samplePreview = generateNotificationMessage(type, {
    recipientName: "Navid Chowdhury",
    recipientPhone: "01711223344",
    orderNumber: "BIN-10512",
    total: 5850,
    itemsSummary: "1x Royal Jacquard Silk Panjabi (Navy, 42)",
    steadfastCode: "ST-DH-89410",
    estimatedDate: "24-48 Hours",
    riderPhone: "+880 1711-987654",
    deliveryOtp: "5914",
    pointsEarned: 290,
    vipTier: "Gold Flagship"
  })

  return NextResponse.json({
    success: true,
    pendingOrders,
    lowStock,
    pendingReturns,
    notifications: notifications.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      link: n.link,
      createdAt: n.createdAt,
      read: n.readBy.includes(adminId),
    })),
    unreadCount,
    logs: notificationHistory,
    preview: samplePreview
  })
}

// POST: Trigger transactional or test notification
export async function POST(request: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const body = await request.json()
    const {
      type = "ORDER_CONFIRMED",
      recipientPhone = "01700000000",
      recipientName = "Valued Patron",
      orderNumber = "BIN-10512",
      total = 5850,
      channel = "BOTH"
    } = body

    const result = await sendNotification(
      type as NotificationType,
      {
        recipientPhone,
        recipientName,
        orderNumber,
        total: Number(total),
        itemsSummary: "1x Royal Jacquard Silk Panjabi - Navy",
        steadfastCode: `ST-DH-${Math.floor(100000 + Math.random() * 900000)}`,
        estimatedDate: "Tomorrow by 6:00 PM",
        riderPhone: "+880 1711-234567",
        deliveryOtp: String(Math.floor(1000 + Math.random() * 9000)),
        pointsEarned: Math.floor(Number(total) * 0.05),
        vipTier: "Silver Arc"
      },
      channel
    )

    return NextResponse.json({
      success: true,
      message: `Notification dispatched successfully to ${recipientPhone} via ${channel}!`,
      logs: result.logs
    })
  } catch (error) {
    console.error("Notification API error:", error)
    return NextResponse.json({ error: "Failed to dispatch notification" }, { status: 500 })
  }
}
