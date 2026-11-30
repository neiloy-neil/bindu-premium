import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { mailchimpSubscribe } from "@/lib/mailchimp"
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

  const existing = await prisma.marketingSubscriber.findUnique({ where: { email } })
  const alreadySubscribed = !!existing && existing.status !== "unsubscribed"

  await mailchimpSubscribe(email, undefined, ["newsletter"])

  if (alreadySubscribed) {
    return NextResponse.json({ ok: true, message: "Already subscribed" })
  }

  // First-time (or returning) subscriber gets the welcome coupon the footer promises.
  const couponCode = await ensureWelcomeCoupon()
  sendNewsletterWelcome({ to: email, couponCode }).catch(() => {})

  return NextResponse.json({ ok: true, message: "Subscribed successfully", couponCode })
}
