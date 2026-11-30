import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { sendOrderMessageNotification } from "@/lib/email"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  const { id } = await params
  const messages = await prisma.orderMessage.findMany({ where: { orderId: id }, orderBy: { createdAt: "asc" } })
  return NextResponse.json(messages)
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireAdmin()
  if (error) return error
  const { id } = await params
  const { message } = await req.json().catch(() => ({ message: "" }))
  const text = typeof message === "string" ? message.trim() : ""
  if (!text) return NextResponse.json({ error: "Message required" }, { status: 400 })

  const order = await prisma.order.findUnique({
    where: { id },
    include: { user: { select: { name: true, email: true } } },
  })
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })

  // Mark all customer messages as read (both the readAt and isRead conventions)
  await prisma.orderMessage.updateMany({
    where: { orderId: id, fromAdmin: false, readAt: null },
    data: { readAt: new Date(), isRead: true },
  })

  const msg = await prisma.orderMessage.create({
    data: {
      orderId: id,
      fromAdmin: true,
      senderRole: "ADMIN",
      senderId: session?.user?.id || "ADMIN",
      message: text,
    },
  })

  const customerEmail = order.user?.email || order.guestEmail
  if (customerEmail) {
    sendOrderMessageNotification({
      to: customerEmail,
      customerName: order.user?.name || order.shippingName || "Valued Customer",
      orderNumber: order.orderNumber,
      orderId: order.id,
      message: text,
    }).catch((err) => console.error("[sendOrderMessageNotification] error:", err))
  }

  return NextResponse.json(msg)
}
