import { APP_URL } from "@/lib/appUrl"
import { NextRequest, NextResponse, after } from "next/server"
import { notifyPaymentFailed } from "@/lib/paymentNotices"

export async function POST(req: NextRequest) {
  const siteUrl = APP_URL
  try {
    const form = await req.formData()
    const orderId = form.get("value_a") as string | null
    if (orderId) after(() => notifyPaymentFailed(orderId))
  } catch {}
  return NextResponse.redirect(`${siteUrl}/checkout?ssl=fail`, 303)
}
