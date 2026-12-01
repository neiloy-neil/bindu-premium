import prisma from "@/lib/prisma"
import type { DeliveryStatus, OrderStatus, PaymentStatus } from "@prisma/client"
import { sendOrderDelivered, sendOrderStatusUpdate } from "@/lib/email"
import { clawbackPointsForOrder } from "@/lib/loyalty"
import { createAdminNotification } from "@/lib/adminNotifications"
import { handleConfirmedPartial } from "@/lib/partialDelivery"

type Mapped = {
  deliveryStatus: DeliveryStatus
  orderStatus?: OrderStatus
  paymentStatus?: PaymentStatus
  notifyCustomer: boolean
  partial?: boolean
}

/**
 * THE mapping from a Steadfast status to our delivery / order status. The webhook, the status-check
 * route and the Delivery "sync" button all use it, so the same parcel can never end up with
 * different statuses depending on how it was refreshed.
 */
export function mapSteadfastToInternal(sfStatus: string): Mapped {
  switch (sfStatus.toLowerCase().trim()) {
    case "delivered":
      return { deliveryStatus: "DELIVERED", orderStatus: "DELIVERED", paymentStatus: "PAID", notifyCustomer: true }

    // Rider-only "delivered" (not yet confirmed by Steadfast): treat as still in transit — no Delivered/Paid,
    // no customer email. The order waits for Steadfast's confirmed "delivered".
    case "delivered_approval_pending":
      return { deliveryStatus: "IN_TRANSIT", notifyCustomer: false }

    // Order status/payment for a confirmed partial are handled by handleConfirmedPartial()
    case "partial_delivered":
      return { deliveryStatus: "DELIVERED", notifyCustomer: false, partial: true }
    // Not confirmed yet: don't touch the order
    case "partial_delivered_approval_pending":
      return { deliveryStatus: "IN_TRANSIT", notifyCustomer: false }

    case "in_transit":
    case "accepted":
    case "picked_up":
    case "shipped":
      return { deliveryStatus: "IN_TRANSIT", orderStatus: "SHIPPED", notifyCustomer: false }

    case "hold":
      return { deliveryStatus: "IN_TRANSIT", notifyCustomer: false }

    case "cancelled":
    case "cancelled_approval_pending":
      return { deliveryStatus: "RETURNED", orderStatus: "CANCELLED", notifyCustomer: false }

    case "returned":
    case "partial_returned":
    case "return_approval_pending":
    case "return_received":
      return { deliveryStatus: "RETURNED", orderStatus: "RETURNED", notifyCustomer: true }

    default:
      // pending / in_review / unknown
      return { deliveryStatus: "PENDING", notifyCustomer: false }
  }
}

const FINAL: OrderStatus[] = ["DELIVERED", "PARTIALLY_DELIVERED", "CANCELLED", "RETURNED"]

/**
 * Applies a Steadfast status to a delivery + its order. Safe to call repeatedly (idempotent):
 * emails / notifications only fire when the order status actually changes, and a final order status is
 * never rewound by a stale "in transit" ping.
 */
export async function applySteadfastStatus(deliveryId: string, sfStatus: string, trackingCode?: string) {
  const delivery = await prisma.delivery.findUnique({
    where: { id: deliveryId },
    include: { order: { include: { user: { select: { email: true, name: true } } } } },
  })
  if (!delivery?.order) return null
  const order = delivery.order
  const mapped = mapSteadfastToInternal(sfStatus)

  await prisma.delivery.update({
    where: { id: delivery.id },
    data: { status: mapped.deliveryStatus, ...(trackingCode ? { trackingCode } : {}) },
  })

  if (mapped.partial) {
    if (!order.partialSettledAt) await handleConfirmedPartial(order.id, null).catch((e) => console.error("[steadfast-sync] partial", e))
    return { deliveryStatus: mapped.deliveryStatus, orderStatus: "PARTIALLY_DELIVERED" as OrderStatus }
  }

  const isFinal = FINAL.includes(order.status)
  const target = mapped.orderStatus
  const allowed = !!target && order.status !== target && (!isFinal || (target === "RETURNED" && order.status === "DELIVERED"))
  const payment = mapped.paymentStatus && order.paymentStatus !== mapped.paymentStatus && order.paymentStatus !== "REFUNDED" ? mapped.paymentStatus : undefined

  if (allowed || (payment && (allowed || order.status === "DELIVERED"))) {
    await prisma.order.update({
      where: { id: order.id },
      data: { ...(allowed ? { status: target } : {}), ...(payment ? { paymentStatus: payment } : {}) },
    })
    await prisma.orderStatusLog
      .create({ data: { orderId: order.id, status: (allowed ? target : order.status) as OrderStatus, note: `Auto-updated from Steadfast: ${sfStatus.toUpperCase()}` } })
      .catch(() => {})

    if (allowed) {
      const email = order.guestEmail || order.user?.email
      const name = order.shippingName || order.user?.name || "Customer"
      if (email && mapped.notifyCustomer) {
        if (target === "DELIVERED") {
          sendOrderDelivered({ to: email, customerName: name, orderNumber: order.orderNumber, productName: "your order" }).catch(() => {})
        } else {
          sendOrderStatusUpdate({ to: email, customerName: name, orderNumber: order.orderNumber, status: target!, note: `Courier update from Steadfast: ${sfStatus.replace(/_/g, " ").toUpperCase()}` }).catch(() => {})
        }
      }
      if (target === "RETURNED") {
        clawbackPointsForOrder(order.id).catch(() => {})
        createAdminNotification({
          type: "order_returned",
          title: `Order #${order.orderNumber} returned`,
          message: `${name}'s order was returned (Steadfast)`,
          link: `/admin/orders/${order.id}`,
          entityId: order.id,
        })
      }
    }
  }

  return { deliveryStatus: mapped.deliveryStatus, orderStatus: (allowed ? target : order.status) as OrderStatus }
}
