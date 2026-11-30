export const PRODUCTION_URL = "https://www.bindupremium.com"

const configuredRaw = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "")
// The apex domain redirects to www; advertise the final address so feed and image links never redirect
const configured = /^https?:\/\/bindupremium\.com$/i.test(configuredRaw) ? PRODUCTION_URL : configuredRaw
const configuredIsLocal = !configured || /localhost|127\.0\.0\.1/i.test(configured)

/**
 * The canonical public URL of this app.
 * Uses NEXT_PUBLIC_SITE_URL, but a missing or localhost value is ignored in production so
 * feeds, sitemaps and share links never advertise a local address.
 */
export const APP_URL = !configuredIsLocal
  ? configured
  : process.env.VERCEL_ENV === "production"
    ? PRODUCTION_URL
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : configured || "http://localhost:3000"

/** Turns a site-relative path like "/photoshoot/a.webp" into a full URL; absolute URLs pass through. */
export function absoluteUrl(pathOrUrl: string | null | undefined, base: string = APP_URL): string {
  const v = (pathOrUrl ?? "").trim()
  if (!v) return ""
  if (/^https?:\/\//i.test(v)) return v
  return `${base.replace(/\/+$/, "")}/${v.replace(/^\/+/, "")}`.replace(/ /g, "%20")
}
