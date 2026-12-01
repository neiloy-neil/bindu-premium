import prisma from "@/lib/prisma"

/** Which admin events alert the admin (bell, pop-up, push). All on by default. */
export const NOTIFICATION_EVENTS = [
  { key: "new_order", label: "New order placed" },
  { key: "low_stock", label: "Low stock" },
  { key: "order_cancelled", label: "Order cancelled" },
  { key: "order_returned", label: "Order returned / partial delivery" },
  { key: "new_customer", label: "New customer" },
  { key: "new_contact_message", label: "New contact message" },
  { key: "exchange_return_overdue", label: "Exchange return overdue" },
  { key: "exchange_refund_overdue", label: "Exchange refund overdue" },
  { key: "daily_summary", label: "Daily summary (8:00 am Dhaka)" },
] as const

export type NotificationPrefs = Record<string, boolean>

const KEY = "admin_notification_prefs"

export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const row = await prisma.setting.findUnique({ where: { key: KEY } }).catch(() => null)
  let saved: NotificationPrefs = {}
  try {
    saved = row?.value ? JSON.parse(row.value) : {}
  } catch {
    /* ignore bad JSON */
  }
  return Object.fromEntries(NOTIFICATION_EVENTS.map((e) => [e.key, saved[e.key] !== false]))
}

export async function saveNotificationPrefs(prefs: NotificationPrefs) {
  const clean = Object.fromEntries(NOTIFICATION_EVENTS.map((e) => [e.key, prefs[e.key] !== false]))
  await prisma.setting.upsert({ where: { key: KEY }, update: { value: JSON.stringify(clean) }, create: { key: KEY, value: JSON.stringify(clean) } })
  return clean
}
