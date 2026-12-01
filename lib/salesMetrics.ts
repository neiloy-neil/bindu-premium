/**
 * Single source of truth for every sales / revenue / delivery number shown in admin.
 *
 * DEFINITIONS (shown to the admin on Dashboard, Analytics and Reports):
 *  - NET SALES = delivered orders only: items minus discount, no delivery charge, no gift wrap.
 *    A settled PARTIAL delivery counts only the items the customer kept (discount applied proportionally);
 *    an unsettled partial counts only the cash collected minus the delivery charge, when known (else 0).
 *  - PIPELINE (pending / confirmed / packed / shipped), PARTIAL REVIEW (partial delivery not yet settled),
 *    CANCELLED and RETURNED are shown separately and never count as sales.
 *  - A sale belongs to the Dhaka calendar day the order was PLACED; "30 days" = today + the previous 29.
 *  - Order count of sales excludes exchange orders; AOV = net sales / that count.
 *  - COGS = units kept x variant cost. Courier fees = what Steadfast kept from payouts.
 *
 * Dashboard, Analytics, Reports, Customers, Cohorts, Orders KPIs and Delivery all read from here,
 * so the numbers can never drift apart.
 */
import type { Prisma } from "@prisma/client"
import prisma from "@/lib/prisma"

export const NON_SALE_STATUSES = ["DRAFT", "CANCELLED", "RETURNED"] as const
/** Orders that count as sales: delivered (fully or partially). */
export const SALE_STATUSES = ["DELIVERED", "PARTIALLY_DELIVERED"] as const
export const PIPELINE_STATUSES = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED"] as const
/** Low stock = 1..LOW_STOCK_MAX units left; out of stock = 0. Used by Dashboard, Inventory, Notifications. */
export const LOW_STOCK_MAX = 5
export const REVENUE_NOTE =
  "Net sales = delivered orders only (items minus discount, no delivery charge). Orders in the pipeline, awaiting partial-delivery review, cancelled or returned are shown separately and never count as sales."

// ─── Dates (Asia/Dhaka, UTC+6, no DST) ──────────────────────────────────────
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000
export const DHAKA_TZ = "Asia/Dhaka"

/** Start (00:00 Dhaka) of the calendar day `n` days ago, as a UTC Date. */
export function dhakaDayStart(daysAgo = 0, from: Date = new Date()): Date {
  const shifted = new Date(from.getTime() + DHAKA_OFFSET_MS)
  shifted.setUTCHours(0, 0, 0, 0)
  shifted.setUTCDate(shifted.getUTCDate() - daysAgo)
  return new Date(shifted.getTime() - DHAKA_OFFSET_MS)
}

/** yyyy-mm-dd key of a date in Dhaka. */
export function dhakaDayKey(d: Date): string {
  return new Date(d.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 10)
}

/** Start of the Dhaka month containing `from`. */
export function dhakaMonthStart(from: Date = new Date()): Date {
  const shifted = new Date(from.getTime() + DHAKA_OFFSET_MS)
  shifted.setUTCDate(1)
  shifted.setUTCHours(0, 0, 0, 0)
  return new Date(shifted.getTime() - DHAKA_OFFSET_MS)
}

/** "today" | "7" | "30" | "90" | "all" -> start date (7 = today + previous 6 days, etc.). */
export function rangeStart(range: string): Date {
  switch (range) {
    case "today":
      return dhakaDayStart(0)
    case "7":
      return dhakaDayStart(6)
    case "30":
      return dhakaDayStart(29)
    case "90":
      return dhakaDayStart(89)
    default:
      return new Date(0)
  }
}

// ─── Money ──────────────────────────────────────────────────────────────────
type MoneyOrder = {
  total: unknown
  subtotal: unknown
  discount: unknown
  partialSettledAt: Date | null
}
type KeptLine = { price: unknown; quantity: number; deliveredQuantity: number | null }

const num = (v: unknown) => Number(v ?? 0) || 0

export const unitsKept = (l: { quantity: number; deliveredQuantity: number | null }) => l.deliveredQuantity ?? l.quantity

/** Share of the order's item value the customer actually pays after the discount. */
export function discountScale(o: { subtotal: unknown; discount: unknown }): number {
  const sub = num(o.subtotal)
  return sub > 0 ? Math.max(0, sub - num(o.discount)) / sub : 1
}

/** Product value (after discount) of the kept units of a settled partial delivery. */
export function partialGoods(o: MoneyOrder, lines: KeptLine[]): number {
  return lines.reduce((s, l) => s + num(l.price) * unitsKept(l), 0) * discountScale(o)
}

// ─── Sale rows ──────────────────────────────────────────────────────────────
export type SaleRow = {
  id: string
  orderNumber: string
  createdAt: Date
  status: string
  orderType: string
  paymentMethod: string
  paymentStatus: string
  shippingDivision: string | null
  userId: string | null
  isExchange: boolean
  /** Net sales of this order (items minus discount; partials = kept goods / collected cash only). */
  revenue: number
  /** Same as revenue (kept for P&L wording). */
  netProduct: number
  /** Delivery charge + gift wrap the customer paid on top (NOT part of net sales). */
  extras: number
  isSettledPartial: boolean
}

export function saleWhere(extra?: Prisma.OrderWhereInput): Prisma.OrderWhereInput {
  return { AND: [{ status: { in: [...SALE_STATUSES] } }, ...(extra ? [extra] : [])] }
}

export async function fetchSaleRows(extra?: Prisma.OrderWhereInput): Promise<SaleRow[]> {
  const orders = await prisma.order.findMany({
    where: saleWhere(extra),
    select: {
      id: true,
      orderNumber: true,
      createdAt: true,
      status: true,
      orderType: true,
      paymentMethod: true,
      paymentStatus: true,
      shippingDivision: true,
      userId: true,
      total: true,
      subtotal: true,
      discount: true,
      shippingCharge: true,
      giftWrapCharge: true,
      partialSettledAt: true,
      partialCollectedAmount: true,
    },
    orderBy: { createdAt: "asc" },
  })

  const partialIds = orders.filter((o) => o.partialSettledAt).map((o) => o.id)
  const partialItems = partialIds.length
    ? await prisma.orderItem.findMany({
        where: { orderId: { in: partialIds } },
        select: { orderId: true, price: true, quantity: true, deliveredQuantity: true },
      })
    : []
  const byOrder = new Map<string, KeptLine[]>()
  for (const it of partialItems) {
    const arr = byOrder.get(it.orderId) ?? []
    arr.push(it)
    byOrder.set(it.orderId, arr)
  }

  return orders.map((o) => {
    const settled = !!o.partialSettledAt
    const unsettledPartial = o.status === "PARTIALLY_DELIVERED" && !settled
    // delivered: items minus discount | settled partial: kept goods | unsettled partial: cash collected - delivery charge
    const net = settled
      ? partialGoods(o, byOrder.get(o.id) ?? [])
      : unsettledPartial
        ? Math.max(0, num(o.partialCollectedAmount) - num(o.shippingCharge))
        : Math.max(0, num(o.subtotal) - num(o.discount))
    const revenue = net
    return {
      id: o.id,
      orderNumber: o.orderNumber,
      createdAt: o.createdAt,
      status: o.status,
      orderType: o.orderType,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      shippingDivision: o.shippingDivision,
      userId: o.userId,
      isExchange: o.orderType === "EXCHANGE",
      revenue,
      netProduct: net,
      extras: num(o.shippingCharge) + num(o.giftWrapCharge),
      isSettledPartial: settled,
    }
  })
}

export type SaleSummary = { revenue: number; orders: number; aov: number }

/** revenue (all sales) / orders (sales excl. exchanges) / AOV — identical everywhere. */
export function summarise(rows: SaleRow[]): SaleSummary {
  const revenue = rows.reduce((s, r) => s + r.revenue, 0)
  const orders = rows.filter((r) => !r.isExchange).length
  return { revenue, orders, aov: orders > 0 ? revenue / orders : 0 }
}

export function revenueByDay(rows: SaleRow[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const r of rows) {
    const k = dhakaDayKey(r.createdAt)
    m.set(k, (m.get(k) ?? 0) + r.revenue)
  }
  return m
}

/** Consecutive Dhaka days (oldest first) from `startDaysAgo` ago to today. */
export function dayKeys(startDaysAgo: number): { key: string; date: Date }[] {
  return Array.from({ length: startDaysAgo + 1 }, (_, i) => {
    const date = dhakaDayStart(startDaysAgo - i)
    return { key: dhakaDayKey(date), date }
  })
}

// ─── Product lines ──────────────────────────────────────────────────────────
export type SaleLine = {
  orderId: string
  createdAt: Date
  productId: string
  productName: string
  units: number
  /** list price x kept units (before order-level discount) */
  grossRevenue: number
  unitCost: number
}

/**
 * Item lines of every sale with units actually kept. Like-for-like exchange swaps (same product,
 * other size/colour) are not a new sale, so they are skipped.
 */
export async function fetchSaleLines(extra?: Prisma.OrderWhereInput): Promise<SaleLine[]> {
  const orders = await prisma.order.findMany({
    where: saleWhere(extra),
    select: {
      id: true,
      createdAt: true,
      orderType: true,
      partialSettledAt: true,
      status: true,
      items: {
        select: {
          productId: true,
          productName: true,
          price: true,
          quantity: true,
          deliveredQuantity: true,
          exchangeReplacesItemId: true,
          variant: { select: { costPrice: true } },
        },
      },
    },
  })

  const sourceIds = orders.flatMap((o) =>
    o.orderType === "EXCHANGE" ? o.items.map((i) => i.exchangeReplacesItemId).filter((x): x is string => !!x) : []
  )
  const sources = sourceIds.length
    ? await prisma.orderItem.findMany({ where: { id: { in: sourceIds } }, select: { id: true, productId: true } })
    : []
  const sourceProduct = new Map(sources.map((s) => [s.id, s.productId]))

  const out: SaleLine[] = []
  for (const o of orders) {
    if (o.status === "PARTIALLY_DELIVERED" && !o.partialSettledAt) continue // unknown kept items until settled
    for (const i of o.items) {
      if (o.orderType === "EXCHANGE" && i.exchangeReplacesItemId && sourceProduct.get(i.exchangeReplacesItemId) === i.productId) continue
      const units = o.partialSettledAt ? unitsKept(i) : i.quantity
      if (units <= 0) continue
      out.push({
        orderId: o.id,
        createdAt: o.createdAt,
        productId: i.productId,
        productName: i.productName,
        units,
        grossRevenue: num(i.price) * units,
        unitCost: num(i.variant?.costPrice),
      })
    }
  }
  return out
}

export function topProductsFrom(lines: SaleLine[], take = 10) {
  const m = new Map<string, { productId: string; name: string; units: number; revenue: number; orders: Set<string> }>()
  for (const l of lines) {
    const e = m.get(l.productId) ?? { productId: l.productId, name: l.productName, units: 0, revenue: 0, orders: new Set<string>() }
    e.units += l.units
    e.revenue += l.grossRevenue
    e.orders.add(l.orderId)
    m.set(l.productId, e)
  }
  return [...m.values()]
    .map((e) => ({ productId: e.productId, name: e.name, units: e.units, revenue: e.revenue, orders: e.orders.size }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, take)
}

/** COGS of the given lines (units kept x variant cost). */
export const cogsOf = (lines: SaleLine[]) => lines.reduce((s, l) => s + l.units * l.unitCost, 0)

// ─── Fulfilment buckets (Orders + Delivery + Dispatch share these) ──────────
export type FulfilmentBucket = "AWAITING" | "IN_TRANSIT" | "DELIVERED" | "PARTIAL" | "FAILED" | "CANCELLED"

/**
 * One state per order, combining the order status with the courier (delivery) status, so the Orders,
 * Delivery and Dispatch pages always agree about the same parcel.
 */
export function fulfilmentBucket(orderStatus: string, deliveryStatus?: string | null): FulfilmentBucket {
  if (orderStatus === "CANCELLED" || orderStatus === "DRAFT") return "CANCELLED"
  if (orderStatus === "RETURNED") return "FAILED"
  if (orderStatus === "PARTIALLY_DELIVERED") return "PARTIAL"
  if (orderStatus === "DELIVERED") return "DELIVERED"
  if (deliveryStatus === "RETURNED" || deliveryStatus === "FAILED") return "FAILED"
  if (deliveryStatus === "DELIVERED") return "DELIVERED"
  if (orderStatus === "SHIPPED" || deliveryStatus === "IN_TRANSIT" || deliveryStatus === "PICKED_UP") return "IN_TRANSIT"
  return "AWAITING"
}

// ─── Where every order went (shown next to Net Sales so the numbers add up) ──
export type BreakdownLine = { count: number; value: number }
export type Breakdown = {
  placed: BreakdownLine
  /** delivered orders, full */
  delivered: BreakdownLine
  /** partial deliveries: value = item value that is awaiting / was settled */
  partialSettled: BreakdownLine
  partialReview: BreakdownLine
  pipeline: BreakdownLine
  cancelled: BreakdownLine
  returned: BreakdownLine
  /** net sales counted from the delivered + partial lines above */
  netSales: number
  salesOrders: number
}

/** Item value (after discount, no delivery) of an order — the unit every non-sale line is valued in. */
const itemValue = (o: { subtotal: unknown; discount: unknown }) => Math.max(0, num(o.subtotal) - num(o.discount))

export async function fetchBreakdown(extra?: Prisma.OrderWhereInput): Promise<Breakdown> {
  const [orders, sales] = await Promise.all([
    prisma.order.findMany({
      where: { AND: [{ status: { not: "DRAFT" }, orderType: { not: "EXCHANGE" } }, ...(extra ? [extra] : [])] },
      select: { status: true, subtotal: true, discount: true, partialSettledAt: true },
    }),
    fetchSaleRows(extra),
  ])
  const line = (): BreakdownLine => ({ count: 0, value: 0 })
  const b: Breakdown = {
    placed: line(),
    delivered: line(),
    partialSettled: line(),
    partialReview: line(),
    pipeline: line(),
    cancelled: line(),
    returned: line(),
    netSales: 0,
    salesOrders: 0,
  }
  for (const o of orders) {
    const v = itemValue(o)
    const add = (l: BreakdownLine) => {
      l.count += 1
      l.value += v
    }
    add(b.placed)
    if (o.status === "DELIVERED") add(b.delivered)
    else if (o.status === "PARTIALLY_DELIVERED") add(o.partialSettledAt ? b.partialSettled : b.partialReview)
    else if (o.status === "CANCELLED") add(b.cancelled)
    else if (o.status === "RETURNED") add(b.returned)
    else add(b.pipeline)
  }
  const s = summarise(sales)
  b.netSales = s.revenue
  b.salesOrders = s.orders
  return b
}
