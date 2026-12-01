import prisma from "@/lib/prisma"
import { sendPaymentReceived, sendPaymentFailed } from "@/lib/email"

// Idempotency without a schema change: a marker row in OrderStatusLog records that
// the email already went out, so gateway retries / IPN + redirect double-fires send once.
const MARK_PAID = "[notice] payment received email sent"
const MARK_FAILED = "[notice] payment failed email sent"

async function load(orderId: string) {
  return prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      total: true,
      paymentStatus: true,
      paymentMethod: true,
      guestEmail: true,
      shippingName: true,
      user: { select: { email: true, name: true } },
    },
  })
}

async function claim(orderId: string, status: any, note: string): Promise<boolean> {
  const exists = await prisma.orderStatusLog.findFirst({ where: { orderId, note }, select: { id: true } })
  if (exists) return false
  await prisma.orderStatusLog.create({ data: { orderId, status, note } })
  return true
}

const METHOD_LABEL: Record<string, string> = {
  BKASH: "bKash",
  NAGAD: "Nagad",
  SSLCOMMERZ: "card / online",
  UDDOKTAPAY: "online",
}

/** Email the customer once when an order's payment is confirmed. Never throws. */
export async function notifyPaymentReceived(orderId: string): Promise<void> {
  try {
    const order = await load(orderId)
    if (!order || order.paymentStatus !== "PAID") return
    const to = order.user?.email || order.guestEmail
    if (!to) return
    if (!(await claim(orderId, order.status, MARK_PAID))) return
    await sendPaymentReceived({
      to,
      customerName: order.user?.name || order.shippingName || "Customer",
      orderNumber: order.orderNumber,
      amount: Number(order.total),
      method: METHOD_LABEL[String(order.paymentMethod)] || String(order.paymentMethod || "online"),
    })
  } catch (err) {
    console.error("notifyPaymentReceived failed", err)
  }
}

/** Email the customer once when an online payment fails (only if the order is still unpaid). Never throws. */
export async function notifyPaymentFailed(orderId: string): Promise<void> {
  try {
    const order = await load(orderId)
    if (!order || order.paymentStatus === "PAID") return
    const to = order.user?.email || order.guestEmail
    if (!to) return
    if (!(await claim(orderId, order.status, MARK_FAILED))) return
    await sendPaymentFailed({
      to,
      customerName: order.user?.name || order.shippingName || "Customer",
      orderNumber: order.orderNumber,
      orderId: order.id,
    })
  } catch (err) {
    console.error("notifyPaymentFailed failed", err)
  }
}
