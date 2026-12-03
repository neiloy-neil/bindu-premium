import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { rateLimit } from "@/lib/rateLimit"
import { sendAdminContactMessageAlert } from "@/lib/email"
import { createAdminNotification } from "@/lib/adminNotifications"

const TYPES: Record<string, string> = {
  boutique: "Independent Boutique",
  chain: "Retail Chain",
  online: "E-Commerce",
  corporate: "Corporate Gifting",
}

// Wholesale inquiry form -> Admin → Inbox (contact message) + email alert + notification bell
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "wholesale-inquiry", { windowMs: 10 * 60_000, max: 5 })
  if (limited) return limited

  const b = await req.json().catch(() => ({}))
  const text = (v: unknown, max = 300) => String(v ?? "").trim().slice(0, max)
  const businessName = text(b.businessName)
  const contactName = text(b.contactName)
  const phone = text(b.phone, 40)
  const email = text(b.email, 200).toLowerCase()

  if (!businessName || !contactName || !phone || !email) {
    return NextResponse.json({ error: "Business name, contact name, phone and email are required." }, { status: 400 })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 })
  }

  const message = [
    `Business: ${businessName}`,
    `Type: ${TYPES[text(b.businessType, 40)] || text(b.businessType, 40) || "—"}`,
    `Contact: ${contactName}`,
    `Phone: ${phone}`,
    `Email: ${email}`,
    `Interested in: ${text(b.productInterest) || "—"}`,
    "",
    text(b.message, 3000) || "(no additional message)",
  ].join("\n")

  const saved = await prisma.contactMessage.create({
    data: { name: contactName, email, subject: `Wholesale inquiry — ${businessName}`, message },
  })

  sendAdminContactMessageAlert({ name: saved.name, email: saved.email, subject: saved.subject, message: saved.message }).catch(() => {})
  createAdminNotification({
    type: "new_contact_message",
    title: `Wholesale inquiry from ${businessName}`,
    message: `${contactName} · ${phone}`,
    link: "/admin/contact",
    entityId: saved.id,
  })

  return NextResponse.json({ ok: true })
}
