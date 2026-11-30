import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { DEFAULT_LOOKS } from "@/app/api/admin/lookbook/route"

export const revalidate = 60

export async function GET() {
  try {
    const setting = await prisma.setting.findUnique({
      where: { key: "curated_lookbooks" },
    }).catch(() => null)

    let looks = DEFAULT_LOOKS
    if (setting?.value) {
      try {
        const parsed = JSON.parse(setting.value)
        if (Array.isArray(parsed) && parsed.length > 0) {
          looks = parsed.filter((l: any) => l.isActive !== false)
        }
      } catch {
        looks = DEFAULT_LOOKS
      }
    }

    return NextResponse.json({ looks })
  } catch (error: any) {
    return NextResponse.json({ error: error.message, looks: DEFAULT_LOOKS }, { status: 500 })
  }
}
