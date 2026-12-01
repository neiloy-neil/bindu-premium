import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { sendSms, getSmsConfig } from "@/lib/sms"

export const dynamic = "force-dynamic"

// Sends exactly one SMS, only when the admin clicks "Send Test SMS".
export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error

  const body = await req.json().catch(() => ({}))
  const to = String(body.to || "").replace(/[^\d+]/g, "")
  if (to.replace(/\D/g, "").length < 10) {
    return NextResponse.json({ ok: false, error: "Enter a valid phone number" }, { status: 400 })
  }

  const cfg = await getSmsConfig()
  if (cfg.provider === "console") {
    return NextResponse.json(
      { ok: false, error: "Provider is set to Off. Choose SSL Wireless or Twilio, save, then test." },
      { status: 400 }
    )
  }

  const result = await sendSms(to, "BINDU PREMIUM: This is a test SMS from your admin settings.", "TEST")
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error || "Test SMS failed" }, { status: 502 })
  return NextResponse.json({ ok: true, message: "Test SMS sent" })
}
