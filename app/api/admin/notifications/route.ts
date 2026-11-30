import { NextRequest, NextResponse } from "next/server"
import {
  notificationHistory,
  sendNotification,
  generateNotificationMessage,
  NotificationType
} from "@/lib/notifications/engine"

// GET: Retrieve recent notification logs & message templates
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const type = (searchParams.get("type") as NotificationType) || "ORDER_CONFIRMED"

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
    logs: notificationHistory,
    preview: samplePreview
  })
}

// POST: Trigger transactional or test notification
export async function POST(request: NextRequest) {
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
