import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { dhakaYear } from "@/lib/dhaka"
import { toQuotation } from "@/lib/wholesale/data"

export const dynamic = "force-dynamic"

const STATUSES = ["DRAFT", "SENT", "APPROVED", "DISPATCHED", "CANCELLED"]

export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  const quotes = await prisma.wholesaleQuote.findMany({ orderBy: { createdAt: "desc" } })
  return NextResponse.json({ success: true, quotes: quotes.map(toQuotation) })
}

export async function POST(request: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const body = await request.json()
    const { retailer, items, subtotal, transportFee = 0, totalAmount, advancePaid = 0, paymentTerms, notes } = body

    if (!retailer?.businessName || !retailer?.phone || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Business name, phone number, and at least one item are required." }, { status: 400 })
    }
    if (!items.some((i: any) => Number(i.totalUnits) > 0)) {
      return NextResponse.json({ error: "Add a quantity for at least one size." }, { status: 400 })
    }

    const year = dhakaYear()
    const count = await prisma.wholesaleQuote.count({ where: { quoteNumber: { startsWith: `BIN-WS-${year}-` } } })
    const quoteNumber = `BIN-WS-${year}-${String(count + 1).padStart(3, "0")}`

    const saved = await prisma.wholesaleQuote.create({
      data: {
        quoteNumber,
        status: "SENT",
        retailer,
        items,
        subtotal: Number(subtotal) || 0,
        transportFee: Number(transportFee) || 0,
        totalAmount: Number(totalAmount) || 0,
        advancePaid: Number(advancePaid) || 0,
        paymentTerms: paymentTerms || "50% Advance Bank Transfer + 50% on Delivery",
        notes: notes || "",
        validUntil: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    })

    return NextResponse.json({ success: true, message: `Wholesale Proforma ${quoteNumber} created successfully!`, quote: toQuotation(saved) })
  } catch (err) {
    console.error("Wholesale API Error:", err)
    return NextResponse.json({ error: "Failed to create wholesale quotation" }, { status: 500 })
  }
}

// PATCH { id, status } — move a quotation through DRAFT → SENT → APPROVED → DISPATCHED / CANCELLED
export async function PATCH(request: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error
  const { id, status } = await request.json().catch(() => ({}))
  if (!id || !STATUSES.includes(status)) return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  const saved = await prisma.wholesaleQuote.update({ where: { id }, data: { status } })
  return NextResponse.json({ success: true, quote: toQuotation(saved) })
}
