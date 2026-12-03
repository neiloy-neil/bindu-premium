import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const fbt = await prisma.frequentlyBoughtTogether.findMany({
      where: { productId: id, related: { isActive: true } },
      orderBy: { sortOrder: "asc" },
      include: {
        related: {
          include: {
            images: { take: 1, orderBy: { sortOrder: "asc" } },
            // only variants that can actually be bought
            variants: { where: { stock: { gt: 0 } }, orderBy: { stock: "desc" } },
          },
        },
      },
    })
    const items = fbt
      .filter((f) => f.related.variants.length > 0) // nothing in stock -> not offered
      .map((f) => {
        const v = f.related.variants[0]
        return {
          id: f.related.id,
          name: f.related.name,
          slug: f.related.slug,
          price: Number(v.price ?? f.related.price),
          comparePrice: f.related.comparePrice ? Number(f.related.comparePrice) : undefined,
          image: f.related.images[0]?.url || null,
          variantId: v.id,
          size: v.size,
          color: v.color,
        }
      })
    return NextResponse.json({ items })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const { relatedId } = await req.json()
    if (!relatedId || relatedId === id) return NextResponse.json({ error: "Invalid relatedId" }, { status: 400 })
    const entry = await prisma.frequentlyBoughtTogether.upsert({
      where: { productId_relatedId: { productId: id, relatedId } },
      update: {},
      create: { productId: id, relatedId },
    })
    return NextResponse.json(entry)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const { relatedId } = await req.json()
    await prisma.frequentlyBoughtTogether.deleteMany({ where: { productId: id, relatedId } })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
