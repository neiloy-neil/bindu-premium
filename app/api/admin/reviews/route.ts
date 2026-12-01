import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  const status = req.nextUrl.searchParams.get("status") || "pending"
  const where =
    status === "pending"
      ? { isApproved: false }
      : status === "approved"
      ? { isApproved: true }
      : {}

  const reviews = await prisma.review.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { name: true, email: true } },
      product: { select: { name: true, slug: true } },
      media: true,
    },
  })

  return NextResponse.json({ reviews })
}

// Approve every pending review at once.
export async function POST(req: NextRequest) {
  const { error, session } = await requireAdmin()
  if (error) return error

  const { action } = await req.json().catch(() => ({ action: "" }))
  if (action !== "approveAllPending") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  }

  const result = await prisma.review.updateMany({ where: { isApproved: false }, data: { isApproved: true } })
  await logAudit({
    actorId: session!.user.id,
    actorEmail: session!.user.email,
    actorRole: session!.user.role,
    action: "review.bulk_approved",
    entityType: "Review",
    after: { count: result.count },
  })
  return NextResponse.json({ ok: true, count: result.count })
}
