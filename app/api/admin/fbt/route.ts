import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

export async function GET(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  const productId = req.nextUrl.searchParams.get("productId")
  if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 })

  const rows = await prisma.frequentlyBoughtTogether.findMany({
    where: { productId },
    include: { related: { include: { images: { take: 1 } } } },
    orderBy: { sortOrder: "asc" },
  })

  const pairs = rows.map((r) => ({
    id: r.id,
    primaryId: r.productId,
    secondaryId: r.relatedId,
    score: r.sortOrder,
    secondary: r.related,
  }))

  return NextResponse.json({ pairs })
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  const body = await req.json()
  const productId: string | undefined = body.productId ?? body.primaryId
  const relatedId: string | undefined = body.relatedId ?? body.secondaryId
  const sortOrder = Number(body.sortOrder ?? body.score ?? 0) || 0

  if (!productId || !relatedId) return NextResponse.json({ error: "productId and relatedId required" }, { status: 400 })
  if (productId === relatedId) return NextResponse.json({ error: "A product cannot be paired with itself" }, { status: 400 })

  const pair = await prisma.frequentlyBoughtTogether.upsert({
    where: { productId_relatedId: { productId, relatedId } },
    create: { productId, relatedId, sortOrder },
    update: { sortOrder },
  })

  return NextResponse.json({ pair })
}

export async function DELETE(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  const { id } = await req.json()
  await prisma.frequentlyBoughtTogether.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
