import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error

  const { id } = await params
  const body = await req.json().catch(() => ({}))

  // Order.tags is a String[] column. Accept an array, or a comma-separated string.
  const raw: unknown[] = Array.isArray(body.tags)
    ? body.tags
    : typeof body.tags === "string"
      ? body.tags.split(",")
      : []
  const tags = Array.from(
    new Set(raw.map((t) => String(t).trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean))
  ).slice(0, 30)

  const order = await prisma.order.update({
    where: { id },
    data: { tags },
    select: { id: true, tags: true },
  })

  return NextResponse.json({ order })
}
