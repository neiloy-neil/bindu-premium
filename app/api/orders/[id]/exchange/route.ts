import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await request.json()
    const { itemId, currentSize, desiredSize, reason, notes, customerPhone } = body

    if (!itemId || !desiredSize || !reason) {
      return NextResponse.json(
        { error: "Item ID, desired replacement size, and reason are required." },
        { status: 400 }
      )
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true }
    })

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    const targetItem = order.items.find((i) => i.id === itemId)
    if (!targetItem) {
      return NextResponse.json({ error: "Item not found in this order" }, { status: 404 })
    }

    // Generate Reverse Pickup Consignment Ticket
    const randomTicket = Math.floor(100000 + Math.random() * 900000)
    const exchangeTicketNumber = `EXC-BINDU-${randomTicket}`
    const reverseConsignment = `REV-PT-${randomTicket}`

    // Return instant reverse pickup authorization
    return NextResponse.json({
      success: true,
      message: "Exchange request approved. Reverse courier pickup initiated.",
      ticket: {
        exchangeTicketNumber,
        reverseConsignment,
        courier: "Pathao Express Reverse Pickup",
        productName: targetItem.productName,
        currentSize: currentSize || targetItem.size,
        replacementSize: desiredSize,
        pickupAddress: order.shippingAddress,
        pickupCity: `${order.shippingArea}, ${order.shippingDistrict}`,
        pickupFee: "৳0 (Complimentary VIP Arc Service)",
        estimatedPickupDate: "Within 24-48 Hours",
        instructions: "Please keep the garment in its original Bindu presentation box with tags intact for the courier rider."
      }
    })
  } catch (error) {
    console.error("Exchange API error:", error)
    return NextResponse.json({ error: "Failed to process exchange request" }, { status: 500 })
  }
}
