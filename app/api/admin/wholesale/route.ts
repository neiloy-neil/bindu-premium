import { NextRequest, NextResponse } from "next/server"
import { initialWholesaleQuotes, WholesaleQuotation } from "@/lib/wholesale/data"

let wholesaleDatabase: WholesaleQuotation[] = [...initialWholesaleQuotes]

export async function GET() {
  return NextResponse.json({
    success: true,
    quotes: wholesaleDatabase
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      retailer,
      items,
      subtotal,
      transportFee = 0,
      totalAmount,
      advancePaid = 0,
      paymentTerms,
      notes
    } = body

    if (!retailer?.businessName || !retailer?.phone || !items || items.length === 0) {
      return NextResponse.json(
        { error: "Business name, phone number, and at least one item are required." },
        { status: 400 }
      )
    }

    const nextNumber = `BIN-WS-2026-${String(wholesaleDatabase.length + 1).padStart(3, "0")}`

    const newQuote: WholesaleQuotation = {
      id: `quote-${Date.now()}`,
      quoteNumber: nextNumber,
      createdAt: new Date().toISOString(),
      validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      status: "SENT",
      retailer,
      items,
      subtotal: Number(subtotal) || 0,
      discountPct: 0,
      discountAmount: 0,
      transportFee: Number(transportFee) || 0,
      totalAmount: Number(totalAmount) || 0,
      advancePaid: Number(advancePaid) || 0,
      balanceDue: (Number(totalAmount) || 0) - (Number(advancePaid) || 0),
      paymentTerms: paymentTerms || "50% Advance Bank Transfer + 50% on Delivery",
      notes: notes || ""
    }

    wholesaleDatabase.unshift(newQuote)

    return NextResponse.json({
      success: true,
      message: `Wholesale Proforma ${newQuote.quoteNumber} created successfully!`,
      quote: newQuote
    })
  } catch (error) {
    console.error("Wholesale API Error:", error)
    return NextResponse.json({ error: "Failed to create wholesale quotation" }, { status: 500 })
  }
}
