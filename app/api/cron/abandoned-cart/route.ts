import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { sendAbandonedCartEmail } from "@/lib/email"

// Vercel Cron / Supabase pg_cron: GET /api/cron/abandoned-cart
// Secured by CRON_SECRET (Authorization: Bearer, x-cron-secret header or ?secret=)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function ensureComebackCoupon() {
  try {
    return await prisma.coupon.upsert({
      where: { code: "COMEBACK5" },
      update: { isActive: true, value: 5, type: "PERCENTAGE" },
      create: { code: "COMEBACK5", type: "PERCENTAGE", value: 5, isActive: true },
    })
  } catch (err) {
    console.error("[abandoned-cart] Failed to upsert COMEBACK5 coupon:", err)
    return null
  }
}

export async function GET(req: Request) {
  const secret =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    req.headers.get("x-cron-secret") ||
    new URL(req.url).searchParams.get("secret")
  if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Admin kill-switch: only an explicit "false" disables the sequence.
  const setting = await prisma.setting.findUnique({ where: { key: "abandoned_cart_email_enabled" } })
  if (setting?.value === "false") return NextResponse.json({ skipped: true })

  const comeback = await ensureComebackCoupon()

  const now = new Date()
  const email1Threshold = new Date(now.getTime() - 60 * 60 * 1000) // 1 hour
  const email2Threshold = new Date(now.getTime() - 24 * 60 * 60 * 1000) // 24 hours
  const email3Threshold = new Date(now.getTime() - 72 * 60 * 60 * 1000) // 72 hours

  const carts = await prisma.abandonedCart.findMany({
    where: {
      email: { not: null },
      isRecovered: false,
      OR: [
        { email1SentAt: null, createdAt: { lte: email1Threshold } },
        { email1SentAt: { not: null }, email2SentAt: null, createdAt: { lte: email2Threshold } },
        { email2SentAt: { not: null }, email3SentAt: null, createdAt: { lte: email3Threshold } },
      ],
    },
    take: 100,
  })

  let sent = 0
  let failed = 0

  for (const cart of carts) {
    if (!cart.email) continue
    const items = cart.items as any[]
    if (!Array.isArray(items) || !items.length) continue

    let sequence: 1 | 2 | 3
    let updateField: Record<string, Date>

    if (!cart.email1SentAt && cart.createdAt <= email1Threshold) {
      sequence = 1
      updateField = { email1SentAt: now }
    } else if (cart.email1SentAt && !cart.email2SentAt && cart.createdAt <= email2Threshold) {
      sequence = 2
      updateField = { email2SentAt: now }
    } else if (cart.email2SentAt && !cart.email3SentAt && cart.createdAt <= email3Threshold) {
      sequence = 3
      updateField = { email3SentAt: now }
    } else {
      continue
    }

    // Invalid address: mark as processed so it is not retried every run.
    if (!EMAIL_RE.test(cart.email.trim())) {
      await prisma.abandonedCart.update({ where: { id: cart.id }, data: updateField }).catch(() => {})
      continue
    }

    try {
      // Registered customers who turned this off are skipped; guests have no account to opt out from.
      const customer = await prisma.user.findUnique({
        where: { email: cart.email },
        select: { abandonedCartEmailsEnabled: true },
      })
      if (customer && !customer.abandonedCartEmailsEnabled) continue

      await sendAbandonedCartEmail({
        to: cart.email,
        customerName: cart.name,
        items: items.map((i: any) => ({
          name: i.name ?? i.productName,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
          price: Number(i.price),
        })),
        subtotal: Number(cart.subtotal),
        sequence,
        couponCode: sequence === 2 ? cart.couponCode ?? comeback?.code ?? null : null,
      })
      await prisma.abandonedCart.update({
        where: { id: cart.id },
        data: { ...updateField, emailSent: true, emailSentAt: updateField[Object.keys(updateField)[0]] },
      })
      sent++
    } catch (err) {
      console.error("[abandoned-cart] Failed to send email:", err)
      failed++
    }
  }

  return NextResponse.json({ ok: true, sent, failed, checked: carts.length })
}
