import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { getSteadfastConfig, createConsignment, mapSteadfastStatus } from "@/lib/steadfast"
import { calculateCodAmount } from "@/app/api/courier/steadfast/route"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const { id } = await params

    const order = await prisma.order.findUnique({
      where: { id },
      select: {
        status: true,
        orderNumber: true,
        shippingName: true,
        shippingPhone: true,
        shippingAddress: true,
        shippingArea: true,
        shippingDistrict: true,
        total: true,
        paymentStatus: true,
        paymentMethod: true,
        depositPaid: true,
        depositAmount: true,
        advancePaid: true,
        advanceCharge: true,
        orderType: true,
        note: true,
        delivery: true,
      },
    })
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })
    if (order.status === "DRAFT") {
      return NextResponse.json({ error: "Convert this draft to an order before dispatching." }, { status: 400 })
    }
    if (order.status === "PARTIALLY_DELIVERED") {
      return NextResponse.json({ error: "This order was partially delivered. Settle it or create an exchange instead of re-dispatching." }, { status: 409 })
    }
    if (order.delivery?.consignmentId) {
      return NextResponse.json({ error: `Already dispatched (consignment ${order.delivery.consignmentId}).` }, { status: 409 })
    }

    const config = await getSteadfastConfig()
    if (!config.apiKey || !config.secretKey) {
      return NextResponse.json({ error: "Steadfast credentials not configured. Add them in Admin → Settings." }, { status: 400 })
    }

    const address = [order.shippingAddress, order.shippingArea, order.shippingDistrict]
      .filter(Boolean)
      .join(", ")

    // COD orders pass the amount still due; prepaid / partially-prepaid orders pass less (or 0)
    const cod_amount = calculateCodAmount(order)

    const consignment = await createConsignment({
      invoice: order.orderNumber,
      recipient_name: order.shippingName,
      recipient_phone: order.shippingPhone,
      recipient_address: address,
      cod_amount,
      note: order.note || undefined,
      exchange: order.orderType === "EXCHANGE",
    })

    const delivery = await prisma.delivery.upsert({
      where: { orderId: id },
      create: {
        orderId: id,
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

    // Only move forward: never turn a Delivered / Cancelled / Returned order back into Shipped
    if (["PENDING", "CONFIRMED", "PACKED"].includes(order.status)) {
      await prisma.order.update({
        where: { id },
        data: { status: "SHIPPED" },
      })
      await prisma.orderStatusLog.create({
        data: {
          orderId: id,
          status: "SHIPPED",
          note: `Sent to Steadfast. Consignment: ${consignment.consignment_id}, Tracking: ${consignment.tracking_code}`,
        },
      })
    }

    return NextResponse.json({ delivery, consignment })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
