import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { mailchimpSubscribe } from "@/lib/mailchimp"
import { brevoSubscribe } from "@/lib/brevo"
import { rateLimit } from "@/lib/rateLimit"
import { ensureWelcomeCoupon } from "@/lib/welcomeCoupon"
import { sendNewsletterWelcome } from "@/lib/email"

export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "newsletter")
  if (limited) return limited

  const { email } = await req.json()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 })
  }

  const normalized = String(email).trim().toLowerCase()
  const existing = await prisma.marketingSubscriber.findUnique({ where: { email: normalized } })
  const alreadySubscribed = !!existing && existing.status !== "unsubscribed"

  // Always record the subscriber in OUR database first (this is what Admin → Subscribers shows). Mailchimp /
  // Brevo are optional extras: without their keys the old code skipped saving entirely, so the footer said
  // "Subscribed" while nothing appeared in the admin.
  await prisma.marketingSubscriber.upsert({
    where: { email: normalized },
    create: { email: normalized, provider: "site", status: "subscribed", tags: ["newsletter"], syncedAt: new Date() },
    update: { status: "subscribed", syncedAt: new Date() },
  })

  await Promise.allSettled([mailchimpSubscribe(normalized, undefined, ["newsletter"]), brevoSubscribe(normalized)])

  if (alreadySubscribed) {
    return NextResponse.json({ ok: true, message: "Already subscribed" })
  }

  // First-time (or returning) subscriber gets the welcome coupon the footer promises.
  const couponCode = await ensureWelcomeCoupon()
  sendNewsletterWelcome({ to: normalized, couponCode }).catch(() => {})

  return NextResponse.json({ ok: true, message: "Subscribed successfully", couponCode })
}
