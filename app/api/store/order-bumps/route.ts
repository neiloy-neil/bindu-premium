import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function GET(req: NextRequest) {
  const cartTotal = Number(req.nextUrl.searchParams.get("cartTotal") || 0)
  const bumps = await prisma.orderBump.findMany({
    where: {
      isActive: true,
      OR: [{ triggerMinTotal: null }, { triggerMinTotal: { lte: cartTotal } }],
      // only offer products that are live and have at least one unit in stock
      product: { is: { isActive: true, variants: { some: { stock: { gt: 0 } } } } },
    },
    include: {
      product: {
        select: { id: true, name: true, slug: true, price: true, images: { take: 1 }, variants: { where: { stock: { gt: 0 } }, select: { id: true, size: true, color: true, stock: true } } },
      },
    },
    orderBy: { sortOrder: "asc" },
    take: 3,
  })
  return NextResponse.json(bumps)
}
