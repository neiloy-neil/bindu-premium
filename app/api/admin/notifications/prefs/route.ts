import { NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { getNotificationPrefs, saveNotificationPrefs, NOTIFICATION_EVENTS } from "@/lib/notificationPrefs"

export const dynamic = "force-dynamic"

export async function GET() {
  const { error } = await requireAdmin()
  if (error) return error
  return NextResponse.json({ prefs: await getNotificationPrefs(), events: NOTIFICATION_EVENTS })
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error
  const body = await req.json().catch(() => ({}))
  return NextResponse.json({ prefs: await saveNotificationPrefs(body.prefs || {}) })
}
