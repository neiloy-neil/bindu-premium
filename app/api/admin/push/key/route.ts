import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { getVapidPublicKey } from "@/lib/push"

export const dynamic = "force-dynamic"

export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  return NextResponse.json({ publicKey: await getVapidPublicKey() })
}
