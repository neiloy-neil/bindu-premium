import prisma from "@/lib/prisma"

/** Fallback used until Settings has its own value (no WhatsApp API: this number is only used for chat links). */
export const DEFAULT_WHATSAPP = "8801602024452"

const digits = (v: string) => v.replace(/[^\d]/g, "")

export async function getContactInfo() {
  const rows = await prisma.setting
    .findMany({ where: { key: { in: ["whatsapp_concierge_number", "support_phone", "support_email"] } } })
    .catch(() => [])
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  const whatsapp = digits(map.whatsapp_concierge_number || "") || DEFAULT_WHATSAPP
  const phone = map.support_phone || `+${whatsapp}`
  return { whatsapp, phone, email: map.support_email || "support@bindupremium.com" }
}
