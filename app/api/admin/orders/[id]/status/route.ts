import { NextResponse, after } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { sendOrderStatusUpdate, sendShippingDispatched, sendOrderDelivered } from "@/lib/email"
import { buildWaLink, buildWhatsAppMessage, sendWhatsAppMessage } from "@/lib/whatsapp"
import { sendSms, smsTemplates } from "@/lib/sms"
import { runWorkflows } from "@/lib/workflowEngine"
import { processReferral } from "@/lib/referral"
import { clawbackPointsForOrder } from "@/lib/loyalty"
import { createAdminNotification } from "@/lib/adminNotifications"

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const body = await req.json()
    const { status, paymentStatus } = body

    const VALID_STATUSES = ["PENDING","CONFIRMED","PACKED","SHIPPED","DELIVERED","CANCELLED","RETURNED"]
    const VALID_PAYMENT_STATUSES = ["UNPAID","PARTIAL","PAID","REFUNDED"]
    // Prevent rewinding past terminal states
    const TERMINAL = ["DELIVERED", "CANCELLED", "RETURNED"] // PARTIALLY_DELIVERED may still move to RETURNED/CANCELLED

    const current = await prisma.order.findUnique({ where: { id }, select: { status: true, total: true, paymentMethod: true } })
    // Only notify the customer when the status really changes (re-saving the same status must not re-send).
    const changed = !!status && current?.status !== status

    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return NextResponse.json({ error: `Invalid status: ${status}` }, { status: 400 })
      }
      if (current && TERMINAL.includes(current.status) && current.status !== status) {
        return NextResponse.json({ error: `Cannot change status from ${current.status}` }, { status: 400 })
      }
    }
    if (paymentStatus && !VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
      return NextResponse.json({ error: `Invalid payment status: ${paymentStatus}` }, { status: 400 })
    }

    const updateData: any = {}
    if (status) updateData.status = status
    if (paymentStatus) {
      updateData.paymentStatus = paymentStatus
      updateData.payment = {
        upsert: {
          where: { orderId: id },
          create: { method: current?.paymentMethod ?? "COD", status: paymentStatus, amount: current?.total ?? 0 },
          update: { status: paymentStatus },
        },
      }
    }

    // Exchange orders hold the replacement size's stock from creation, so
    // cancelling one must release it (regular orders never reserved it here).
    const before = status === "CANCELLED"
      ? await prisma.order.findUnique({
          where: { id },
          select: { status: true, orderType: true, items: { select: { variantId: true, quantity: true } } },
        })
      : null

    const order = await prisma.order.update({
      where: { id },
      data: updateData,
      include: { user: { select: { email: true, name: true, referredByCode: true } }, items: { select: { productName: true }, take: 1 } },
    })

    if (before?.orderType === "EXCHANGE" && before.status !== "CANCELLED") {
      for (const it of before.items) {
        await prisma.productVariant.update({ where: { id: it.variantId }, data: { stock: { increment: it.quantity } } })
      }
    }

    // Admin confirmation is the "genuine order" signal for COD/manual orders;
    // processReferral is idempotent per order so gateway orders can't double-pay.
    if (status === "CONFIRMED" && order.userId && order.user?.referredByCode) {
      processReferral(order.userId, order.user.referredByCode, order.id).catch(() => {})
    }

    if ((status === "CANCELLED" || status === "RETURNED") && order.userId) {
      clawbackPointsForOrder(order.id).catch(() => {})
    }

    if (status === "CANCELLED" || status === "RETURNED") {
      createAdminNotification({
        type: status === "CANCELLED" ? "order_cancelled" : "order_returned",
        title: `Order #${order.orderNumber} ${status === "CANCELLED" ? "cancelled" : "returned"}`,
        message: `${order.user?.name || order.shippingName || "Customer"}'s order was marked ${status.toLowerCase()}`,
        link: `/admin/orders/${order.id}`,
        entityId: order.id,
      }).catch(() => {})
    }

    if (status) {
      await prisma.orderStatusLog.create({
        data: { orderId: id, status, note: `Status updated to ${status} via Admin Panel` },
      })

      // Email notification — runs after response via after() so Vercel doesn't kill it
      const toEmail = order.user?.email || order.guestEmail
      const customerName = order.user?.name || order.shippingName
      if (toEmail && changed) {
        after(async () => {
          if (status === "SHIPPED") {
            await sendShippingDispatched({
              to: toEmail,
              customerName: customerName || "Customer",
              orderNumber: order.orderNumber,
              courierName: body.courierName || "Our courier",
              trackingNumber: body.trackingNumber || "",
              trackingUrl: body.trackingUrl,
            }).catch(() => {})
          } else if (status === "DELIVERED") {
            await sendOrderDelivered({
              to: toEmail,
              customerName: customerName || "Customer",
              orderNumber: order.orderNumber,
              productName: order.items[0]?.productName || "your order",
            }).catch(() => {})
          } else if (["CONFIRMED", "PROCESSING", "CANCELLED"].includes(status)) {
            await sendOrderStatusUpdate({
              to: toEmail,
              customerName: customerName || "Customer",
              orderNumber: order.orderNumber,
              status,
              note: body.note,
            }).catch(() => {})
          }
        })
      }
    }

    // SMS notifications
    if (changed && order.shippingPhone) {
      if (status === "SHIPPED") {
        sendSms(order.shippingPhone, smsTemplates.orderShipped(order.orderNumber, body.trackingNumber || ""), "order_shipped").catch(() => {})
      } else if (status === "DELIVERED") {
        sendSms(order.shippingPhone, smsTemplates.orderDelivered(order.orderNumber), "order_delivered").catch(() => {})
      } else if (status === "CANCELLED") {
        sendSms(order.shippingPhone, smsTemplates.orderCancelled(order.orderNumber), "order_cancelled").catch(() => {})
      }
    }

    // Workflow engine: ORDER_STATUS_CHANGED (fire-and-forget)
    if (changed) {
      runWorkflows("ORDER_STATUS_CHANGED", { orderId: id, status, previousStatus: current?.status }).catch(() => {})
    }

    // WhatsApp: send via the Business API when configured, otherwise hand the admin a click-to-chat link.
    let whatsappLink: string | null = null
    let whatsappSent = false
    if (changed && order.shippingPhone) {
      const message = buildWhatsAppMessage({
        customerName: order.user?.name || order.shippingName || "Customer",
        orderNumber: order.orderNumber,
        status,
        trackingNumber: body.trackingNumber || undefined,
        note: body.note || undefined,
      })
      whatsappSent = await sendWhatsAppMessage(order.shippingPhone, message).catch(() => false)
      if (!whatsappSent) whatsappLink = buildWaLink(order.shippingPhone, message)
    }

    return NextResponse.json({ ...order, whatsappLink, whatsappSent })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
