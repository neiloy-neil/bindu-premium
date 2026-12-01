import prisma from "@/lib/prisma"
import { getPackzyPayouts, getPackzyPayoutById } from "@/lib/steadfast"
import { sendOrderPartiallyDelivered } from "@/lib/email"
import { createAdminNotification } from "@/lib/adminNotifications"

type ItemLite = { id: string; quantity: number; price: number; productName: string; size: string; color: string }

/**
 * Payment status of a partially delivered COD order. Never PAID in full: PARTIAL means part of the cash was
 * collected (or is not known yet); UNPAID means the courier collected no more than the delivery charge,
 * i.e. nothing for the goods.
 */
export function partialPaymentStatus(shippingCharge: unknown, collected: number | null): "PARTIAL" | "UNPAID" {
  if (collected != null && collected <= (Number(shippingCharge) || 0)) return "UNPAID"
  return "PARTIAL"
}

export type MatchResult =
  | { status: "unique"; delivered: Record<string, number>; shippingCharged: boolean }
  | { status: "none" }
  | { status: "ambiguous"; count: number }

const TOLERANCE = 1.0 // taka
const MAX_COMBOS = 50_000

/**
 * Cash we expected to collect for a delivered set of units, given order discount and prepaid money.
 * goods = sum(price*qty) scaled so the order discount applies proportionally.
 */
function goodsValue(items: ItemLite[], delivered: Record<string, number>, subtotal: number, discount: number): number {
  const raw = items.reduce((s, it) => s + it.price * (delivered[it.id] ?? 0), 0)
  const scale = subtotal > 0 ? Math.max(0, subtotal - discount) / subtotal : 1
  return raw * scale
}

/** Prepaid money (deposit/advance already paid) that reduces the cash collected at the door. */
export function prepaidAmount(order: { depositPaid: boolean; depositAmount: any }): number {
  return order.depositPaid ? Number(order.depositAmount) || 0 : 0
}

/**
 * Finds the one set of delivered units whose value (optionally + delivery charge, minus prepaid)
 * equals the cash collected. Returns "unique" only when exactly one distinct set fits.
 */
export function matchDeliveredItems(
  order: { subtotal: any; discount: any; shippingCharge: any; depositPaid: boolean; depositAmount: any },
  items: ItemLite[],
  collected: number
): MatchResult {
  const subtotal = Number(order.subtotal)
  const discount = Number(order.discount)
  const shipping = Number(order.shippingCharge) || 0
  const prepaid = prepaidAmount(order)

  let combos = 1
  for (const it of items) combos *= it.quantity + 1
  if (combos > MAX_COMBOS) return { status: "none" }

  const totalUnits = items.reduce((s, i) => s + i.quantity, 0)
  const found = new Map<string, { delivered: Record<string, number>; shippingCharged: boolean }>()
  const current: Record<string, number> = {}

  const walk = (idx: number) => {
    if (idx === items.length) {
      const units = Object.values(current).reduce((s, n) => s + n, 0)
      if (units === 0 || units === totalUnits) return // partial means some, not none / not all
      const goods = goodsValue(items, current, subtotal, discount)
      for (const shippingCharged of [true, false]) {
        const expected = goods + (shippingCharged ? shipping : 0) - prepaid
        if (Math.abs(expected - collected) <= TOLERANCE) {
          const key = items.map((i) => current[i.id]).join(",")
          if (!found.has(key)) found.set(key, { delivered: { ...current }, shippingCharged })
        }
      }
      return
    }
    const it = items[idx]
    for (let q = 0; q <= it.quantity; q++) {
      current[it.id] = q
      walk(idx + 1)
    }
  }
  walk(0)

  if (found.size === 0) return { status: "none" }
  if (found.size > 1) return { status: "ambiguous", count: found.size }
  const only = [...found.values()][0]
  return { status: "unique", delivered: only.delivered, shippingCharged: only.shippingCharged }
}

/** Looks through recent Steadfast payouts for the settled cod_amount of a consignment. */
export async function lookupCollectedFromPayouts(consignmentId: string): Promise<number | null> {
  const wanted = String(consignmentId).trim()
  if (!wanted) return null
  try {
    let checked = 0
    for (let page = 1; page <= 3; page++) {
      const { payments } = await getPackzyPayouts(page)
      if (!payments.length) break
      for (const p of payments) {
        if (checked++ >= 25) return null
        const id = p.payment_id ?? p.id
        if (id == null) continue
        const detail = await getPackzyPayoutById(id)
        const lists = [
          detail?.consignments,
          detail?.data?.consignments,
          detail?.payment?.consignments,
          detail?.payment?.parcels,
          detail?.parcels,
        ].filter(Array.isArray) as any[][]
        for (const list of lists) {
          for (const c of list) {
            const cid = String(c.consignment_id ?? c.consignmentId ?? c.id ?? "").trim()
            if (cid === wanted) {
              const amt = Number(c.cod_amount ?? c.collected_amount ?? c.amount)
              if (Number.isFinite(amt)) return amt
            }
          }
        }
      }
    }
  } catch (err) {
    console.error("[partial-delivery] payout lookup failed", err)
  }
  return null
}

export type SettleResult = { ok: true; restocked: number } | { ok: false; error: string }

/**
 * Settles a partial delivery: records delivered units per line, puts undelivered units back in stock
 * (delta-based, so re-settling never double counts), sets payment to PARTIAL and emails the customer.
 */
export async function settlePartialDelivery(
  orderId: string,
  deliveredQtys: Record<string, number>,
  collected: number | null,
  source: string
): Promise<SettleResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, user: { select: { email: true, name: true } } },
  })
  if (!order) return { ok: false, error: "Order not found" }
  if (order.status !== "PARTIALLY_DELIVERED" && order.status !== "DELIVERED" && order.status !== "SHIPPED") {
    return { ok: false, error: `Order is ${order.status}; cannot settle a partial delivery` }
  }

  let totalDelivered = 0
  let totalUnits = 0
  for (const it of order.items) {
    const q = Math.floor(Number(deliveredQtys[it.id] ?? 0))
    if (!Number.isFinite(q) || q < 0 || q > it.quantity) return { ok: false, error: `Invalid quantity for ${it.productName}` }
    deliveredQtys[it.id] = q
    totalDelivered += q
    totalUnits += it.quantity
  }
  if (totalDelivered === 0) {
    return { ok: false, error: "Nothing was delivered. Cancel or return the order instead of settling it as a partial delivery." }
  }
  if (totalDelivered === totalUnits) {
    return { ok: false, error: "Every unit was delivered, so this is a normal delivery. Mark the order Delivered instead." }
  }

  let restocked = 0
  await prisma.$transaction(async (tx) => {
    for (const it of order.items) {
      const newDelivered = deliveredQtys[it.id]
      const alreadyRestocked = it.deliveredQuantity == null ? 0 : it.quantity - it.deliveredQuantity
      const nowRestocked = it.quantity - newDelivered
      const delta = nowRestocked - alreadyRestocked
      if (delta !== 0) {
        await tx.productVariant.update({
          where: { id: it.variantId },
          data: { stock: delta > 0 ? { increment: delta } : { decrement: -delta } },
        })
      }
      restocked += nowRestocked
      await tx.orderItem.update({ where: { id: it.id }, data: { deliveredQuantity: newDelivered } })
    }
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "PARTIALLY_DELIVERED",
        paymentStatus: partialPaymentStatus(order.shippingCharge, collected),
        partialCollectedAmount: collected,
        partialSettledAt: new Date(),
      },
    })
    await tx.orderStatusLog.create({
      data: {
        orderId: order.id,
        status: "PARTIALLY_DELIVERED",
        note: `Partial delivery settled (${source}): ${totalDelivered}/${totalUnits} units delivered, ${restocked} returned to stock${
          collected != null ? `, ৳${Math.round(collected)} collected` : ""
        }`,
      },
    })
  })

  const email = order.guestEmail || order.user?.email
  if (email) {
    sendOrderPartiallyDelivered({
      to: email,
      customerName: order.shippingName || order.user?.name || "there",
      orderNumber: order.orderNumber,
      amountCollected: collected,
      delivered: order.items
        .filter((i) => deliveredQtys[i.id] > 0)
        .map((i) => `${i.productName} (${i.size}${i.color ? ", " + i.color : ""}) × ${deliveredQtys[i.id]}`),
      returned: order.items
        .filter((i) => deliveredQtys[i.id] < i.quantity)
        .map((i) => `${i.productName} (${i.size}${i.color ? ", " + i.color : ""}) × ${i.quantity - deliveredQtys[i.id]}`),
    }).catch((err) => console.error("[partial-delivery] email failed", err))
  }
  return { ok: true, restocked }
}

/**
 * Called when Steadfast confirms a partial delivery. Marks the order, then settles it automatically if
 * the collected cash is known and matches exactly one set of items; otherwise raises an admin task.
 */
export async function handleConfirmedPartial(orderId: string, collectedHint: number | null): Promise<"settled" | "pending"> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, delivery: true },
  })
  if (!order) return "pending"
  if (order.partialSettledAt) return "settled"

  if (order.status !== "PARTIALLY_DELIVERED" || order.paymentStatus === "PAID") {
    await prisma.order.update({
      where: { id: orderId },
      data: { status: "PARTIALLY_DELIVERED", ...(order.paymentMethod === "COD" ? { paymentStatus: partialPaymentStatus(order.shippingCharge, collectedHint) } : {}) },
    })
    await prisma.orderStatusLog
      .create({ data: { orderId, status: "PARTIALLY_DELIVERED", note: "Steadfast confirmed a partial delivery" } })
      .catch(() => {})
  }

  let collected = collectedHint
  if (collected == null && order.delivery?.consignmentId) {
    collected = await lookupCollectedFromPayouts(order.delivery.consignmentId)
  }

  if (collected != null) {
    const items: ItemLite[] = order.items.map((i) => ({
      id: i.id,
      quantity: i.quantity,
      price: Number(i.price),
      productName: i.productName,
      size: i.size,
      color: i.color,
    }))
    const m = matchDeliveredItems(order, items, collected)
    if (m.status === "unique") {
      const r = await settlePartialDelivery(orderId, m.delivered, collected, "auto-match")
      if (r.ok) return "settled"
    }
  }

  if (collected != null) {
    // Remember the cash even when the items could not be matched: Net Sales counts collected cash minus delivery charge
    await prisma.order
      .update({
        where: { id: orderId },
        data: {
          partialCollectedAmount: collected,
          ...(order.paymentMethod === "COD" ? { paymentStatus: partialPaymentStatus(order.shippingCharge, collected) } : {}),
        },
      })
      .catch(() => {})
  }

  await createAdminNotification({
    type: "order_returned",
    title: `Order #${order.orderNumber} partially delivered`,
    message:
      collected == null
        ? "Steadfast confirmed a partial delivery. The collected amount isn't known yet — open the order to settle it."
        : "Steadfast confirmed a partial delivery but the items couldn't be matched uniquely — open the order to settle it.",
    link: `/admin/orders/${orderId}`,
    entityId: orderId,
  })
  return "pending"
}

/** Re-checks unsettled partials (payout may have appeared). Throttled to every ~30 minutes. */
export async function retryPendingPartials(): Promise<number> {
  const key = "partial_retry_last_run"
  const now = Date.now()
  try {
    const last = await prisma.setting.findUnique({ where: { key } })
    if (last && now - Number(last.value) < 30 * 60 * 1000) return 0
    await prisma.setting.upsert({ where: { key }, update: { value: String(now) }, create: { key, value: String(now) } })
  } catch {
    return 0
  }
  const pending = await prisma.order.findMany({
    where: { status: "PARTIALLY_DELIVERED", partialSettledAt: null },
    select: { id: true },
    take: 20,
  })
  let settled = 0
  for (const o of pending) {
    const full = await prisma.order.findUnique({ where: { id: o.id }, include: { delivery: true } })
    if (!full?.delivery?.consignmentId) continue
    const collected = await lookupCollectedFromPayouts(full.delivery.consignmentId)
    if (collected == null) continue
    if ((await handleConfirmedPartial(o.id, collected)) === "settled") settled++
  }
  return settled
}

/**
 * Copies what Steadfast kept per parcel (delivery charge in its payout records) onto Delivery.charge so the
 * Reports P&L can show a real courier-fee line. Throttled (~60 min) and best-effort: if the payout detail
 * carries no fee field, nothing is written and the P&L simply shows ৳0 fees recorded.
 */
export async function syncCourierFees(force = false): Promise<number> {
  const key = "courier_fee_sync_last_run"
  const now = Date.now()
  try {
    const last = await prisma.setting.findUnique({ where: { key } })
    if (!force && last && now - Number(last.value) < 60 * 60 * 1000) return 0
    await prisma.setting.upsert({ where: { key }, update: { value: String(now) }, create: { key, value: String(now) } })
  } catch {
    return 0
  }
  let updated = 0
  try {
    let checked = 0
    for (let page = 1; page <= 3; page++) {
      const { payments } = await getPackzyPayouts(page)
      if (!payments.length) break
      for (const p of payments) {
        if (checked++ >= 25) return updated
        const id = p.payment_id ?? p.id
        if (id == null) continue
        const detail = await getPackzyPayoutById(id)
        const lists = [detail?.consignments, detail?.data?.consignments, detail?.payment?.consignments, detail?.payment?.parcels, detail?.parcels].filter(
          Array.isArray
        ) as any[][]
        for (const list of lists) {
          for (const c of list) {
            const cid = String(c.consignment_id ?? c.consignmentId ?? c.id ?? "").trim()
            const fee = Number(c.delivery_charge ?? c.delivery_fee ?? c.charge ?? c.cod_fee)
            if (!cid || !Number.isFinite(fee) || fee <= 0) continue
            const r = await prisma.delivery.updateMany({ where: { consignmentId: cid, charge: { not: fee } }, data: { charge: fee } })
            updated += r.count
          }
        }
      }
    }
  } catch (err) {
    console.error("[courier-fees] sync failed", err)
  }
  return updated
}
