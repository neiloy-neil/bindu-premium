import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { getConsignmentStatus, getTrackingTimeline } from "@/lib/steadfast"

export const dynamic = "force-dynamic"

const COURIER_MESSAGES: Record<string, string> = {
  in_review: "Consignment created, awaiting rider pickup from warehouse.",
  pending: "Rider assigned, parcel scheduled for pickup.",
  picked_up: "Picked up by courier rider, en route to sorting hub.",
  in_transit: "In transit to destination delivery branch.",
  out_for_delivery: "Out for delivery with your local courier rider.",
  delivered: "Parcel delivered successfully.",
  partial_delivered: "Parcel partially delivered.",
  cancelled: "Delivery cancelled.",
  returned: "Parcel returned to warehouse.",
  hold: "Delivery placed on temporary hold by courier.",
  exceptional: "Delivery exception noted. Our team is monitoring.",
}

// Public order lookup — no login required. Requires both order number AND
// phone number to match, so a stranger can't browse someone else's order
// just by guessing/incrementing order numbers.
export async function POST(req: Request) {
  try {
    const { orderNumber, phone } = await req.json()
    if (!orderNumber || !phone) {
      return NextResponse.json({ error: "Order number and phone number are required" }, { status: 400 })
    }

    const order = await prisma.order.findFirst({
      where: {
        orderNumber: { equals: String(orderNumber).trim(), mode: "insensitive" },
        shippingPhone: String(phone).trim(),
      },
      include: {
        items: { include: { product: { include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } } } },
        delivery: true,
        statusLogs: { orderBy: { createdAt: "asc" } },
      },
    })

    if (!order) {
      return NextResponse.json({ error: "No order found with that order number and phone number" }, { status: 404 })
    }

    let liveCourierStatus: string | null = null
    let liveCourierMessage: string | null = null
    let trackingTimeline: unknown[] = []

    // If the order has a courier consignment, fetch real-time status and timeline
    if (order.delivery?.consignmentId || order.delivery?.trackingCode) {
      try {
        const [statusResult, timelineResult] = await Promise.allSettled([
          order.delivery.consignmentId ? getConsignmentStatus(order.delivery.consignmentId) : Promise.resolve(null),
          getTrackingTimeline(order.orderNumber),
        ])

        if (statusResult.status === "fulfilled" && statusResult.value?.status) {
          liveCourierStatus = statusResult.value.status
          liveCourierMessage =
            COURIER_MESSAGES[statusResult.value.status.toLowerCase()] || `Courier Status: ${statusResult.value.status}`
        }
        if (timelineResult.status === "fulfilled" && Array.isArray(timelineResult.value)) {
          trackingTimeline = timelineResult.value
        }
      } catch {
        liveCourierStatus = order.delivery.status
      }
    }

    const netCodDue =
      order.paymentStatus === "PAID"
        ? 0
        : Math.max(
            0,
            Math.round(
              Number(order.total) -
                (order.depositPaid ? Number(order.depositAmount || 0) : 0) -
                (order.advancePaid ? Number(order.advanceCharge || 0) : 0)
            )
          )

    return NextResponse.json({
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      total: Number(order.total),
      subtotal: Number(order.subtotal),
      shippingCharge: Number(order.shippingCharge),
      discount: Number(order.discount),
      depositAmount: Number(order.depositAmount || 0),
      depositPaid: order.depositPaid,
      netCodDue,
      createdAt: order.createdAt,
      shippingName: order.shippingName,
      shippingArea: order.shippingArea,
      shippingDistrict: order.shippingDistrict,
      items: order.items.map((i) => ({
        productName: i.productName,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        price: Number(i.price),
        image: i.product?.images?.[0]?.url || null,
      })),
      delivery: order.delivery
        ? {
            courier: order.delivery.courier,
            consignmentId: order.delivery.consignmentId,
            trackingCode: order.delivery.trackingCode,
            status: order.delivery.status,
            liveCourierStatus,
            liveCourierMessage,
            timeline: trackingTimeline,
          }
        : null,
      statusLogs: order.statusLogs.map((l) => ({ status: l.status, createdAt: l.createdAt })),
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to query order" }, { status: 500 })
  }
}
