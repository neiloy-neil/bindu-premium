import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { WA_TEMPLATES, waSentTag } from "@/lib/whatsappTemplates"

export const dynamic = "force-dynamic"

// POST { orderId, template } — remembers that a WhatsApp template was sent (order tag "wa:<template>")
export async function POST(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error
  const { orderId, template } = await req.json().catch(() => ({}))
  if (!orderId || !WA_TEMPLATES.some((t) => t.key === template)) return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { tags: true } })
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })
  const tag = waSentTag(template)
  if (!order.tags.includes(tag)) await prisma.order.update({ where: { id: orderId }, data: { tags: [...order.tags, tag] } })
  return NextResponse.json({ ok: true })
}
