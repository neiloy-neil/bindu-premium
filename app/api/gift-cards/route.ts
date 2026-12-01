import { NextRequest, NextResponse } from "next/server"
import { dhakaDate } from "@/lib/dhaka"

// In-memory demo gift card store with realistic fallback codes
const giftCardDatabase = new Map<string, {
  code: string
  initialAmount: number
  balance: number
  senderName: string
  recipientName: string
  recipientPhone: string
  recipientEmail: string
  message: string
  theme: string
  expiryDate: string
  isRedeemed: boolean
  createdAt: string
}>([
  [
    "BINDU-GIFT-EID2026-VIP",
    {
      code: "BINDU-GIFT-EID2026-VIP",
      initialAmount: 5000,
      balance: 5000,
      senderName: "Bindu VIP Club",
      recipientName: "Valued Patron",
      recipientPhone: "01700000000",
      recipientEmail: "vip@bindupremium.com",
      message: "May this season bring refined elegance and timeless style.",
      theme: "midnight-gold",
      expiryDate: "2027-12-31",
      isRedeemed: false,
      createdAt: new Date().toISOString(),
    }
  ],
  [
    "BINDU-WELCOME-2000",
    {
      code: "BINDU-WELCOME-2000",
      initialAmount: 2000,
      balance: 2000,
      senderName: "Bindu Concierge",
      recipientName: "New Member",
      recipientPhone: "01800000000",
      recipientEmail: "welcome@bindupremium.com",
      message: "Experience the pinnacle of craftsmanship on your first purchase.",
      theme: "sapphire-navy",
      expiryDate: "2027-06-30",
      isRedeemed: false,
      createdAt: new Date().toISOString(),
    }
  ]
])

// GET: Check Gift Card Balance & Details
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get("code")?.trim().toUpperCase()

  if (!code) {
    return NextResponse.json({ error: "Gift card code is required" }, { status: 400 })
  }

  const giftCard = giftCardDatabase.get(code)

  if (!giftCard) {
    return NextResponse.json(
      { error: "Invalid or expired gift card code. Please check your 16-character code." },
      { status: 404 }
    )
  }

  if (giftCard.balance <= 0) {
    return NextResponse.json(
      { error: "This gift card has already been fully redeemed (Balance: ৳0)." },
      { status: 400 }
    )
  }

  return NextResponse.json({
    success: true,
    code: giftCard.code,
    balance: giftCard.balance,
    initialAmount: giftCard.initialAmount,
    recipientName: giftCard.recipientName,
    senderName: giftCard.senderName,
    message: giftCard.message,
    theme: giftCard.theme,
    expiryDate: giftCard.expiryDate,
  })
}

// POST: Generate a new Gift Card (e-commerce purchase)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      amount,
      senderName,
      senderEmail,
      recipientName,
      recipientEmail,
      recipientPhone,
      message,
      theme = "midnight-gold",
      deliveryDate,
    } = body

    if (!amount || amount < 500) {
      return NextResponse.json({ error: "Minimum gift card value is ৳500" }, { status: 400 })
    }
    if (!senderName || !recipientName || (!recipientEmail && !recipientPhone)) {
      return NextResponse.json(
        { error: "Sender name, recipient name, and at least one contact channel (phone or email) are required." },
        { status: 400 }
      )
    }

    // Generate unique 16-character formatted code: BINDU-XXXX-YYYY-ZZZZ
    const randomSegment = () => Math.random().toString(36).substring(2, 6).toUpperCase()
    const generatedCode = `BINDU-${randomSegment()}-${randomSegment()}-${randomSegment()}`

    const newGiftCard = {
      code: generatedCode,
      initialAmount: Number(amount),
      balance: Number(amount),
      senderName,
      recipientName,
      recipientPhone: recipientPhone || "",
      recipientEmail: recipientEmail || "",
      message: message || "A gift of refined taste and bespoke luxury.",
      theme,
      expiryDate: dhakaDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)),
      isRedeemed: false,
      createdAt: new Date().toISOString(),
    }

    giftCardDatabase.set(generatedCode, newGiftCard)

    return NextResponse.json({
      success: true,
      message: `Luxury Gift Card for ৳${amount.toLocaleString()} generated successfully!`,
      giftCard: {
        code: generatedCode,
        amount: Number(amount),
        recipientName,
        recipientPhone,
        recipientEmail,
        theme,
        deliveryDate: deliveryDate || "Instant",
      },
    })
  } catch (error) {
    return NextResponse.json({ error: "Failed to create gift card" }, { status: 500 })
  }
}
