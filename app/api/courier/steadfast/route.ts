import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { createConsignment, getConsignmentStatus, mapSteadfastStatus } from "@/lib/steadfast"
import { applySteadfastStatus } from "@/lib/steadfastSync"

export const dynamic = "force-dynamic"

// Helper to calculate exact COD collect amount
export function calculateCodAmount(order: {
  paymentMethod: string
  paymentStatus: string
  total: any
  depositPaid?: boolean
  depositAmount?: any
  advancePaid?: boolean
  advanceCharge?: any
}): number {
  if (order.paymentStatus === "PAID") return 0
  if (order.paymentMethod !== "COD") return 0

  const total = Number(order.total) || 0
  const deposit = order.depositPaid ? Number(order.depositAmount) || 0 : 0
  const advance = order.advancePaid ? Number(order.advanceCharge) || 0 : 0
  const netDue = Math.max(0, total - deposit - advance)
  return Math.round(netDue)
}

// POST: create a Steadfast consignment for an order (1-Click Dispatch)
export async function POST(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const { orderId } = await req.json()
    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 })
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { delivery: true },
    })

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }
    if (order.status === "PARTIALLY_DELIVERED") {
      return NextResponse.json({ error: "This order was partially delivered; settle it or create an exchange instead of re-dispatching." }, { status: 409 })
    }

    if (!order.shippingPhone) {
      return NextResponse.json({ error: "Order is missing shipping phone number" }, { status: 400 })
    }

    const addressParts = [
      order.shippingAddress,
      order.shippingArea,
      order.shippingDistrict,
      order.shippingDivision,
    ].filter(Boolean)

    const fullAddress = addressParts.join(", ") || "Address not provided"
    const codAmount = calculateCodAmount(order)

    const consignment = await createConsignment({
      invoice: order.orderNumber,
      recipient_name: order.shippingName || "Customer",
      recipient_phone: order.shippingPhone,
      recipient_address: fullAddress,
      cod_amount: codAmount,
      note: order.note ?? undefined,
      exchange: order.orderType === "EXCHANGE",
    })

    // Upsert delivery record
    const delivery = await prisma.delivery.upsert({
      where: { orderId },
      create: {
        orderId,
        courier: "STEADFAST",
        consignmentId: String(consignment.consignment_id),
        trackingCode: consignment.tracking_code,
        status: mapSteadfastStatus((consignment.status || "in_review").toLowerCase()),
      },
      update: {
        courier: "STEADFAST",
        consignmentId: String(consignment.consignment_id),
        trackingCode: consignment.tracking_code,
        status: mapSteadfastStatus((consignment.status || "in_review").toLowerCase()),
      },
    })

    // Update order status to SHIPPED if currently PENDING, CONFIRMED, or PACKED
    if (["PENDING", "CONFIRMED", "PACKED"].includes(order.status)) {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: "SHIPPED" },
      })
    }

    return NextResponse.json({
      success: true,
      consignment,
      delivery,
      codAmount,
    })
  } catch (err: any) {
    console.error("[Steadfast Courier Dispatch Error]:", err)
    return NextResponse.json(
      { error: err.message || "Failed to dispatch order to Steadfast" },
      { status: 500 }
    )
  }
}

// GET: check status of a consignment
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  const consignmentId = req.nextUrl.searchParams.get("consignmentId")
  if (!consignmentId) return NextResponse.json({ error: "consignmentId required" }, { status: 400 })

  try {
    const result = await getConsignmentStatus(consignmentId)
    const delivery = await prisma.delivery.findFirst({ where: { consignmentId } })

    // Same mapping + idempotent update as the webhook and the Delivery "sync" button (lib/steadfastSync)
    const applied = delivery ? await applySteadfastStatus(delivery.id, result.status || "") : null
    return NextResponse.json({ status: result.status, internalStatus: applied?.orderStatus ?? null })
  } catch (err: any) {
    console.error("[Steadfast Status Check Error]:", err)
    return NextResponse.json(
      { error: err.message || "Failed to fetch Steadfast status" },
      { status: 500 }
    )
  }
}
