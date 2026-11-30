import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export const DEFAULT_TRENDING = [
  "Minimalist Jacquard Panjabi",
  "280 GSM Heavyweight Tee",
  "Mercerized Pique Polo",
  "Tailored Cotton Pajama",
  "Tapered Stretch Chino",
  "The Eid Edit",
]

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim()

  // Return trending keywords if no query
  if (!q || q.length < 2) {
    try {
      const topAnalytics = await prisma.searchAnalytic.groupBy({
        by: ["query"],
        _count: { query: true },
        orderBy: { _count: { query: "desc" } },
        take: 6,
      }).catch(() => [])

      const trendingFromDB = topAnalytics.map((a) => a.query).filter((q) => q && q.length > 2)
      const trending = trendingFromDB.length >= 3 ? trendingFromDB : DEFAULT_TRENDING

      return NextResponse.json({ products: [], categories: [], trending, total: 0 })
    } catch {
      return NextResponse.json({ products: [], categories: [], trending: DEFAULT_TRENDING, total: 0 })
    }
  }

  try {
    const words = q.split(/\s+/).filter(Boolean)

    // Build OR conditions for partial matching across multiple fields
    const wordConditions = words.flatMap((word) => [
      { name: { contains: word, mode: "insensitive" as const } },
      { description: { contains: word, mode: "insensitive" as const } },
      { tags: { contains: word, mode: "insensitive" as const } },
      { category: { name: { contains: word, mode: "insensitive" as const } } },
    ])

    const [products, matchingCategories] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true, OR: wordConditions },
        include: {
          images: { take: 1, orderBy: { sortOrder: "asc" } },
          category: { select: { id: true, name: true, slug: true } },
          variants: { select: { id: true, size: true, color: true, stock: true } },
        },
        take: 20,
      }).catch(() => []),
      prisma.category.findMany({
        where: {
          isActive: true,
          OR: words.map((w) => ({ name: { contains: w, mode: "insensitive" as const } })),
        },
        select: { id: true, name: true, slug: true },
        take: 4,
      }).catch(() => []),
    ])

    // Sort exact matches higher
    const sorted = [...products].sort((a, b) => {
      const aExact = a.name.toLowerCase().includes(q.toLowerCase()) ? 2 : 0
      const bExact = b.name.toLowerCase().includes(q.toLowerCase()) ? 2 : 0
      return bExact - aExact
    })

    const topResults = sorted.slice(0, 8).map((p: any) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: Number(p.price),
      comparePrice: p.comparePrice ? Number(p.comparePrice) : null,
      category: p.category ? { name: p.category.name, slug: p.category.slug } : null,
      images: p.images.map((img: any) => ({ url: img.url })),
      sizes: Array.from(new Set(p.variants.map((v: any) => v.size).filter(Boolean))),
    }))

    // Fire-and-forget search analytics logging
    prisma.searchAnalytic.create({
      data: {
        query: q,
        resultsCount: sorted.length,
        sessionId: req.cookies.get("session_id")?.value || null,
      },
    }).catch(() => {})

    return NextResponse.json({
      products: topResults,
      categories: matchingCategories,
      trending: DEFAULT_TRENDING,
      total: sorted.length,
    })
  } catch (error: any) {
    return NextResponse.json({ products: [], categories: [], trending: DEFAULT_TRENDING, total: 0 })
  }
}
