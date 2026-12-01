// Light server-side cleaner for admin-authored HTML (CMS pages). Removes scripts, embeds,
// inline event handlers and javascript:/data: URLs. Not a general-purpose sanitizer.
const BLOCKED_TAGS = ["script", "style", "iframe", "object", "embed", "form", "link", "meta", "base", "noscript"]

export function sanitizeHtml(input: string | null | undefined): string {
  let html = String(input ?? "")
  for (const tag of BLOCKED_TAGS) {
    html = html.replace(new RegExp(`<${tag}\b[^>]*>[\s\S]*?<\/${tag}\s*>`, "gi"), "")
    html = html.replace(new RegExp(`<\/?${tag}\b[^>]*>`, "gi"), "")
  }
  html = html.replace(/\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
  html = html.replace(/\s(href|src|xlink:href|action|formaction)\s*=\s*("|')\s*(javascript|vbscript|data):[^"']*\2/gi, ' $1="#"')
  return html
}
