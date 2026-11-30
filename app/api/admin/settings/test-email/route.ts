import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import prisma from "@/lib/prisma"
import { sendEmail } from "@/lib/email"

export async function POST(req: Request) {
  const { error, session } = await requireAdmin()
  if (error) return error

  const body = await req.json().catch(() => ({}))
  const to: string | undefined = body.to || session!.user.email || undefined
  if (!to) return NextResponse.json({ error: "Recipient email required" }, { status: 400 })

  const keys = ["smtp_host", "smtp_user", "smtp_pass", "smtp_from_name", "store_name"]
  const rows = await prisma.setting.findMany({ where: { key: { in: keys } } })
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]))

  const smtpHost = s.smtp_host || process.env.SMTP_HOST
  const smtpReady = !!(smtpHost && (s.smtp_user || process.env.SMTP_USER) && (s.smtp_pass || process.env.SMTP_PASS))
  const provider = smtpReady ? smtpHost : process.env.BREVO_API_KEY ? "Brevo" : process.env.RESEND_API_KEY ? "Resend" : null

  if (!provider) {
    return NextResponse.json(
      { error: "No email provider configured. Fill in SMTP Host, User and Password, or set BREVO_API_KEY / RESEND_API_KEY." },
      { status: 400 }
    )
  }

  const storeName = s.smtp_from_name || s.store_name || "Bindu Premium"

  try {
    await sendEmail({
      to,
      subject: `${storeName} — email test`,
      html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"></head><body style="margin:0;padding:24px;background:#F8F9FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif">
  <div style="max-width:480px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EB">
    <div style="background:#071B3B;padding:24px;text-align:center;border-bottom:3px solid #FF6A00">
      <div style="color:#FFFFFF;font-size:18px;font-weight:800;letter-spacing:0.25em;text-transform:uppercase">${storeName}</div>
    </div>
    <div style="padding:32px">
      <h2 style="margin:0 0 12px;color:#071B3B;font-size:22px">Email is working.</h2>
      <p style="color:#4B5563;font-size:14px;line-height:1.7">Transactional emails from <strong>${storeName}</strong> are being delivered via <strong>${provider}</strong>.</p>
      <p style="color:#6B7280;font-size:12px;margin-top:24px">Sent to: ${to}</p>
    </div>
  </div>
</body></html>`,
    })

    return NextResponse.json({ ok: true, message: `Test email sent to ${to}`, provider })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Send failed" }, { status: 500 })
  }
}
