export interface WholesaleItem {
  id: string
  productName: string
  sku: string
  retailPrice: number
  negotiatedWholesalePrice: number
  quantitiesBySize: Record<string, number> // e.g. { "38": 10, "40": 20, "42": 25, "44": 15 }
  totalUnits: number
  lineTotal: number
}

export interface WholesaleQuotation {
  id: string
  quoteNumber: string
  createdAt: string
  validUntil: string
  status: "DRAFT" | "SENT" | "APPROVED" | "DISPATCHED" | "CANCELLED"
  retailer: {
    businessName: string
    contactPerson: string
    phone: string
    email: string
    tradeLicenseNo?: string
    deliveryAddress: string
    district: string
  }
  items: WholesaleItem[]
  subtotal: number
  discountPct: number
  discountAmount: number
  transportFee: number
  totalAmount: number
  advancePaid: number
  balanceDue: number
  paymentTerms: string
  notes?: string
}

/** Converts a stored WholesaleQuote row (Prisma) to the shape the admin screen uses. */
export function toQuotation(q: any): WholesaleQuotation {
  return {
    id: q.id,
    quoteNumber: q.quoteNumber,
    createdAt: q.createdAt.toISOString(),
    validUntil: q.validUntil.toISOString(),
    status: q.status,
    retailer: q.retailer,
    items: q.items,
    subtotal: Number(q.subtotal),
    discountPct: Number(q.discountPct),
    discountAmount: Number(q.discountAmount),
    transportFee: Number(q.transportFee),
    totalAmount: Number(q.totalAmount),
    advancePaid: Number(q.advancePaid),
    balanceDue: Number(q.totalAmount) - Number(q.advancePaid),
    paymentTerms: q.paymentTerms,
    notes: q.notes ?? "",
  }
}
