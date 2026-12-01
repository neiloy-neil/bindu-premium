import prisma from "@/lib/prisma"
import { checkSteadfastFraud, type SteadfastFraudReport } from "@/lib/steadfast"
import { checkFraudNetwork, type FraudNetworkReport } from "@/lib/fraudChecker"

export type RiskLevel = "NEW" | "LOW" | "MEDIUM" | "HIGH"

export type CustomerRisk = {
  phone: string
  totalOrders: number
  delivered: number
  returnedOrCancelled: number
  pending: number
  successRate: number | null // null when not enough history to judge
  riskLevel: RiskLevel
  steadfast?: SteadfastFraudReport | null
  network?: FraudNetworkReport | null // multi-courier fraud screening API
  fraudWarning?: string | null
}

const FAILED_STATUSES = ["CANCELLED", "RETURNED"] as const
// A partial delivery is settled but counts only half as a success (customer refused part of the parcel).
const SETTLED_STATUSES = ["DELIVERED", "PARTIALLY_DELIVERED", "CANCELLED", "RETURNED"] as const

/**
 * Computes a phone number's delivery track record from our own store history
 * combined with real-time Steadfast Courier Network fraud checks.
 */
export async function getCustomerRisk(phone: string, forceFresh = false): Promise<CustomerRisk> {
  const normalizedPhone = phone.trim()

  const [orders, sfFraud, network] = await Promise.all([
    prisma.order.findMany({
      where: { shippingPhone: normalizedPhone, status: { not: "DRAFT" } },
      select: { status: true },
    }),
    checkSteadfastFraud(normalizedPhone, forceFresh),
    checkFraudNetwork(normalizedPhone, forceFresh),
  ])

  const totalOrders = orders.length
  const delivered = orders.filter((o) => o.status === "DELIVERED").length
  const returnedOrCancelled = orders.filter((o) =>
    FAILED_STATUSES.includes(o.status as (typeof FAILED_STATUSES)[number])
  ).length
  const settled = orders.filter((o) =>
    SETTLED_STATUSES.includes(o.status as (typeof SETTLED_STATUSES)[number])
  ).length
  const pending = totalOrders - settled

  // Need at least 2 settled orders before we trust internal success rate
  const partial = orders.filter((o) => o.status === "PARTIALLY_DELIVERED").length
  const internalSuccessRate = settled >= 2 ? (delivered + partial * 0.5) / settled : null

  let riskLevel: RiskLevel = "NEW"
  let fraudWarning: string | null = null

  // 1. Evaluate internal store history
  if (internalSuccessRate !== null) {
    if (internalSuccessRate >= 0.8) riskLevel = "LOW"
    else if (internalSuccessRate >= 0.5) riskLevel = "MEDIUM"
    else {
      riskLevel = "HIGH"
      fraudWarning = `Internal history: ${returnedOrCancelled} cancelled/returned out of ${settled} settled orders.`
    }
  }

  // 2. Evaluate Steadfast Courier Network Fraud check
  if (sfFraud) {
    if (sfFraud.totalReports > 0 || sfFraud.doubtfulReports) {
      riskLevel = "HIGH"
      fraudWarning = `Steadfast Alert: ${sfFraud.totalReports} fraud report(s) logged across courier network${sfFraud.fraudCategories.length ? ` (${sfFraud.fraudCategories.join(", ")})` : ""}.`
    } else if (sfFraud.risk_level === "HIGH") {
      riskLevel = "HIGH"
      fraudWarning = `Steadfast Network: High return risk (${sfFraud.deliveryRatio ?? 0}% delivered / ${sfFraud.returnRatio ?? 0}% returned).`
    } else if (sfFraud.risk_level === "MEDIUM" && riskLevel !== "HIGH") {
      riskLevel = "MEDIUM"
      fraudWarning = `Steadfast Network: Moderate return rate (${sfFraud.deliveryRatio ?? 0}% delivery success).`
    }
  }

  // 3. Evaluate the multi-courier fraud screening API (Steadfast, Pathao, RedX, CarryBee, Paperfly).
  // Only escalate — never lower — the level from the sources above.
  if (network && (network.totalParcel > 0 || network.unresolvedReports > 0)) {
    const rank = { NEW: 0, LOW: 1, MEDIUM: 2, HIGH: 3 } as const
    if (rank[network.riskLevel] > rank[riskLevel]) {
      riskLevel = network.riskLevel
      fraudWarning =
        network.unresolvedReports > 0
          ? `Courier network: ${network.unresolvedReports} unresolved fraud complaint(s) against this number.`
          : `Courier network: ${network.status} (${network.score ?? "?"}% delivered across ${network.totalParcel} parcels).`
    }
  }

  return {
    phone: normalizedPhone,
    totalOrders,
    delivered,
    returnedOrCancelled,
    pending,
    successRate: internalSuccessRate,
    riskLevel,
    steadfast: sfFraud,
    network,
    fraudWarning,
  }
}

export async function getCustomerRiskBatch(phones: string[]): Promise<Map<string, CustomerRisk>> {
  const uniquePhones = Array.from(new Set(phones.map((p) => p.trim())))
  if (uniquePhones.length === 0) return new Map()

  const orders = await prisma.order.findMany({
    where: { shippingPhone: { in: uniquePhones }, status: { not: "DRAFT" } },
    select: { shippingPhone: true, status: true },
  })

  const byPhone = new Map<string, { status: string }[]>()
  for (const o of orders) {
    const list = byPhone.get(o.shippingPhone) ?? []
    list.push(o)
    byPhone.set(o.shippingPhone, list)
  }

  const result = new Map<string, CustomerRisk>()
  for (const phone of uniquePhones) {
    const phoneOrders = byPhone.get(phone) ?? []
    const totalOrders = phoneOrders.length
    const delivered = phoneOrders.filter((o) => o.status === "DELIVERED").length
    const returnedOrCancelled = phoneOrders.filter((o) =>
      FAILED_STATUSES.includes(o.status as (typeof FAILED_STATUSES)[number])
    ).length
    const settled = phoneOrders.filter((o) =>
      SETTLED_STATUSES.includes(o.status as (typeof SETTLED_STATUSES)[number])
    ).length
    const pending = totalOrders - settled
    const partial = phoneOrders.filter((o) => o.status === "PARTIALLY_DELIVERED").length
    const successRate = settled >= 2 ? (delivered + partial * 0.5) / settled : null

    let riskLevel: RiskLevel = "NEW"
    if (successRate !== null) {
      if (successRate >= 0.8) riskLevel = "LOW"
      else if (successRate >= 0.5) riskLevel = "MEDIUM"
      else riskLevel = "HIGH"
    }

    result.set(phone, { phone, totalOrders, delivered, returnedOrCancelled, pending, successRate, riskLevel })
  }

  return result
}

