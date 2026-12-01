import prisma from "@/lib/prisma"
import { getNotificationPrefs } from "@/lib/notificationPrefs"
import { sendPushToAdmins } from "@/lib/push"

export type AdminNotificationType = "new_order" | "low_stock" | "order_cancelled" | "order_returned" | "new_customer" | "new_contact_message" | "exchange_return_overdue" | "exchange_refund_overdue" | "daily_summary"

type CreateInput = {
  type: AdminNotificationType
  title: string
  message: string
  link?: string
  entityId?: string
}

/**
 * Records an event in the admin notification center. Fire-and-forget --
 * never throws, so a notification failure can't break checkout, order
 * updates, or any other flow that triggers one of these.
 */
export async function createAdminNotification(input: CreateInput): Promise<void> {
  try {
    // Respect Admin notification settings: a muted event is neither recorded nor pushed
    const prefs = await getNotificationPrefs()
    if (prefs[input.type] === false) return
    await prisma.adminNotification.create({
      data: {
        type: input.type,
        title: input.title,
        message: input.message,
        link: input.link || null,
        entityId: input.entityId || null,
      },
    })
    // Browser push to subscribed admin devices (best effort)
    sendPushToAdmins({ title: input.title, body: input.message, url: input.link || "/admin", tag: input.type }).catch(() => {})
  } catch (err) {
    console.error("createAdminNotification failed", err)
  }
}
