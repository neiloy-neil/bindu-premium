/**
 * The canonical public URL of this app.
 * Set NEXT_PUBLIC_SITE_URL in your Vercel environment variables.
 */
export const APP_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_ENV === "production"
    ? "https://bindupremiumbd.com"
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000")

/** Turns a site-relative path like "/photoshoot/a.webp" into a full URL; absolute URLs pass through. */
export function absoluteUrl(pathOrUrl: string | null | undefined, base: string = APP_URL): string {
  const v = (pathOrUrl ?? "").trim()
  if (!v) return ""
  if (/^https?:\/\//i.test(v)) return v
  return `${base.replace(/\/+$/, "")}/${v.replace(/^\/+/, "")}`.replace(/ /g, "%20")
}
