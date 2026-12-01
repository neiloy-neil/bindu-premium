import { NextResponse } from "next/server"

/**
 * Shared secret check for scheduled jobs.
 * Vercel Cron calls the route with `Authorization: Bearer <CRON_SECRET>`; a manual call may also
 * use the `x-cron-secret` header or `?secret=`. Returns a 401 response to send back, or null when
 * the caller is allowed. With no CRON_SECRET set, only local development is let through.
 */
export function requireCronSecret(req: Request): NextResponse | null {
  const expected = process.env.CRON_SECRET
  if (!expected) {
    if (process.env.NODE_ENV === "development") return null
    return NextResponse.json(
      { error: "Unauthorized", hint: "CRON_SECRET is not set. Add it in the Vercel project's environment variables." },
      { status: 401 }
    )
  }
  const given =
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ||
    req.headers.get("x-cron-secret") ||
    new URL(req.url).searchParams.get("secret")
  if (given !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  return null
}
