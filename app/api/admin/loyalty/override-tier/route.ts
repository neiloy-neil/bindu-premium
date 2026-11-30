import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const body = await req.json()
    const { userId, tier } = body

    if (!userId || !["MEMBER", "SILVER", "GOLD"].includes(tier)) {
      return NextResponse.json({ error: "Invalid user or tier" }, { status: 400 })
    }

    // Remove existing tier override tags
    await prisma.customerTag.deleteMany({
      where: {
        userId,
        tag: { in: ["TIER:MEMBER", "TIER:SILVER", "TIER:GOLD"] },
      },
    }).catch(() => null)

    // Add new tier tag
    await prisma.customerTag.create({
      data: {
        userId,
        tag: `TIER:${tier}`,
      },
    })

    return NextResponse.json({ success: true, tier })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
