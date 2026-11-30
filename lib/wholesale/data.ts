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

export const initialWholesaleQuotes: WholesaleQuotation[] = [
  {
    id: "quote-1",
    quoteNumber: "BIN-WS-2026-001",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    validUntil: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(),
    status: "APPROVED",
    retailer: {
      businessName: "Elegance Menswear Boutique",
      contactPerson: "Mr. Mahfuzur Rahman",
      phone: "01712345678",
      email: "mahfuz@elegancemenswear.com",
      tradeLicenseNo: "TR-DH-89410-2025",
      deliveryAddress: "Shop 14, 2nd Floor, Zindabazar Shopping Complex",
      district: "Sylhet"
    },
    items: [
      {
        id: "wi-1",
        productName: "Imperial Jacquard Royal Panjabi - Navy",
        sku: "PAN-JAC-NVY",
        retailPrice: 5450,
        negotiatedWholesalePrice: 3500,
        quantitiesBySize: { "38": 10, "40": 25, "42": 30, "44": 15 },
        totalUnits: 80,
        lineTotal: 280000
      },
      {
        id: "wi-2",
        productName: "Signature Supima Cotton 240 GSM Polo - White & Navy",
        sku: "POLO-SUP-MIX",
        retailPrice: 2400,
        negotiatedWholesalePrice: 1550,
        quantitiesBySize: { "S": 15, "M": 30, "L": 35, "XL": 20 },
        totalUnits: 100,
        lineTotal: 155000
      }
    ],
    subtotal: 435000,
    discountPct: 0,
    discountAmount: 0,
    transportFee: 3500,
    totalAmount: 438500,
    advancePaid: 219250,
    balanceDue: 219250,
    paymentTerms: "50% Advance Bank Transfer (Received) + 50% Upon Delivery via Steadfast Cargo",
    notes: "Festive Eid stockist batch. Includes 180 complimentary gold foil presentation boxes & branded hangers."
  },
  {
    id: "quote-2",
    quoteNumber: "BIN-WS-2026-002",
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    validUntil: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString(),
    status: "SENT",
    retailer: {
      businessName: "Regal Attire Ltd.",
      contactPerson: "Tanvir Hasan",
      phone: "01819998877",
      email: "tanvir@regalattire.bd",
      tradeLicenseNo: "TR-CTG-44912",
      deliveryAddress: "GEC Circle Flagship Store, Nasirabad",
      district: "Chattogram"
    },
    items: [
      {
        id: "wi-3",
        productName: "Heritage Fine Cotton Formal Shirts - White & Sky",
        sku: "SHIRT-FC-MIX",
        retailPrice: 3800,
        negotiatedWholesalePrice: 2450,
        quantitiesBySize: { "38": 10, "40": 20, "42": 20, "44": 10 },
        totalUnits: 60,
        lineTotal: 147000
      }
    ],
    subtotal: 147000,
    discountPct: 0,
    discountAmount: 0,
    transportFee: 2000,
    totalAmount: 149000,
    advancePaid: 0,
    balanceDue: 149000,
    paymentTerms: "50% Advance upon Proforma Confirmation, balance before Steadfast dispatch",
    notes: "Initial trial batch for Chattogram retail showroom."
  }
]
