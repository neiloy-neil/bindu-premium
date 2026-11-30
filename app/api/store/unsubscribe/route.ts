import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { mailchimpUnsubscribe } from "@/lib/mailchimp"

// Marks the subscriber as unsubscribed locally and in Mailchimp. Both are best-effort
// so a failure in one never blocks the customer's opt-out.
async function unsubscribe(email: string) {
  await prisma.marketingSubscriber
    .updateMany({ where: { email }, data: { status: "unsubscribed" } })
    .catch(() => {})
  await mailchimpUnsubscribe(email).catch(() => {})
}

export async function GET(req: Request) {
  const email = new URL(req.url).searchParams.get("email")?.toLowerCase().trim()
  if (!email || !email.includes("@")) {
    return NextResponse.redirect(new URL("/unsubscribed?error=1", req.url))
  }

  await unsubscribe(email)

  return NextResponse.redirect(new URL(`/unsubscribed?email=${encodeURIComponent(email)}`, req.url))
}

export async function POST(req: Request) {
  const { email } = await req.json().catch(() => ({}))
  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 })
  }

  await unsubscribe(email.toLowerCase().trim())

  return NextResponse.json({ success: true, message: "You've been unsubscribed from our mailing list." })
}
