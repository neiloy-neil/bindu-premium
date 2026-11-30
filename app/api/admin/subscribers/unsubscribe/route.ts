import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { brevoUnsubscribe } from "@/lib/brevo"
import { mailchimpUnsubscribe } from "@/lib/mailchimp"

export async function POST(req: NextRequest) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const { email } = await req.json()
  if (!email) return NextResponse.json({ error: "email required" }, { status: 400 })

  const subscriber = await prisma.marketingSubscriber.findUnique({ where: { email } })
  if (subscriber?.provider === "mailchimp") {
    await mailchimpUnsubscribe(email).catch(() => {})
  } else {
    await brevoUnsubscribe(email)
  }

  // Providers skip the database write when their API key is not configured,
  // so always record the opt-out locally.
  await prisma.marketingSubscriber.updateMany({ where: { email }, data: { status: "unsubscribed" } })

  return NextResponse.json({ ok: true })
}
