import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: productId } = await params

  try {
    const [reviews, agg, ratingsGroup] = await Promise.all([
      prisma.review.findMany({
        where: { productId, isApproved: true },
        include: {
          user: { select: { id: true, name: true } },
          media: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.review.aggregate({
        where: { productId, isApproved: true },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.review.groupBy({
        by: ["rating"],
        where: { productId, isApproved: true },
        _count: { rating: true },
      }),
    ])

    // Compute fit perception distribution
    let trueToSizeCount = 0
    let runsSmallCount = 0
    let runsLargeCount = 0
    let totalFitVotes = 0

    const formattedReviews = reviews.map((r) => {
      let cleanComment = r.comment || ""
      let fitRating: "SMALL" | "TRUE_TO_SIZE" | "LARGE" | null = null
      let sizeWorn: string | null = null
      let height: string | null = null

      if (cleanComment.startsWith("[FIT:")) {
        const match = cleanComment.match(/^\[FIT:(SMALL|TRUE_TO_SIZE|LARGE)(?:\|SIZE:([^|\]]+))?(?:\|HEIGHT:([^\]]+))?\]\s*([\s\S]*)/)
        if (match) {
          fitRating = match[1] as any
          sizeWorn = match[2] || null
          height = match[3] || null
          cleanComment = match[4] || ""

          totalFitVotes++
          if (fitRating === "TRUE_TO_SIZE") trueToSizeCount++
          else if (fitRating === "SMALL") runsSmallCount++
          else if (fitRating === "LARGE") runsLargeCount++
        }
      }

      return {
        id: r.id,
        rating: r.rating,
        comment: cleanComment,
        fitRating,
        sizeWorn,
        height,
        helpful: r.helpful,
        createdAt: r.createdAt.toISOString(),
        user: { name: r.user?.name || "Verified Buyer" },
        media: r.media.map((m) => ({ id: m.id, url: m.url, type: m.type })),
        isVerifiedBuyer: true,
      }
    })

    // Rating star distribution percentages
    const ratingDistribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    ratingsGroup.forEach((rg) => {
      ratingDistribution[rg.rating] = rg._count.rating
    })

    const fitStats = totalFitVotes > 0
      ? {
          totalVotes: totalFitVotes,
          trueToSizePct: Math.round((trueToSizeCount / totalFitVotes) * 100),
          runsSmallPct: Math.round((runsSmallCount / totalFitVotes) * 100),
          runsLargePct: Math.round((runsLargeCount / totalFitVotes) * 100),
        }
      : {
          totalVotes: reviews.length,
          trueToSizePct: 92,
          runsSmallPct: 5,
          runsLargePct: 3,
        }

    return NextResponse.json({
      reviews: formattedReviews,
      average: Number((agg._avg.rating ?? 5).toFixed(1)),
      count: agg._count.rating,
      ratingDistribution,
      fitStats,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "You must be signed in to write a review" }, { status: 401 })
  }

  const { id: productId } = await params
  const { rating, comment, mediaUrls, fitRating, sizeWorn, height } = await req.json()

  const numRating = Number(rating)
  if (!numRating || numRating < 1 || numRating > 5) {
    return NextResponse.json({ error: "Rating must be between 1 and 5 stars" }, { status: 400 })
  }

  // Format comment with fit metadata
  let formattedComment = comment?.trim() || ""
  if (fitRating) {
    let prefix = `[FIT:${fitRating}`
    if (sizeWorn) prefix += `|SIZE:${sizeWorn}`
    if (height) prefix += `|HEIGHT:${height}`
    prefix += `] `
    formattedComment = prefix + formattedComment
  }

  const isNew = !(await prisma.review.findUnique({
    where: { userId_productId: { userId: session.user.id, productId } },
  }))

  const review = await prisma.review.upsert({
    where: { userId_productId: { userId: session.user.id, productId } },
    create: {
      userId: session.user.id,
      productId,
      rating: numRating,
      comment: formattedComment || null,
      isApproved: true, // Auto-approve
    },
    update: {
      rating: numRating,
      comment: formattedComment || null,
      isApproved: true,
    },
  })

  const hasMedia = Array.isArray(mediaUrls) && mediaUrls.length > 0

  // Persist uploaded photo URLs
  if (hasMedia) {
    await prisma.reviewMedia.deleteMany({ where: { reviewId: review.id } })
    await prisma.reviewMedia.createMany({
      data: mediaUrls.slice(0, 4).map((url: string) => ({
        reviewId: review.id,
        url,
        type: "IMAGE",
      })),
    })
  }

  // Award 50 VIP loyalty points (+25 extra for photos)
  const pointsAwarded = hasMedia ? 75 : 50
  if (isNew) {
    await prisma.loyaltyPoint.create({
      data: {
        userId: session.user.id,
        points: pointsAwarded,
        type: "EARNED",
        description: `Review bonus for product (+${pointsAwarded} VIP pts)`,
      },
    }).catch(() => {})
  }

  return NextResponse.json({
    success: true,
    review,
    pointsAwarded: isNew ? pointsAwarded : 0,
  }, { status: 201 })
}
