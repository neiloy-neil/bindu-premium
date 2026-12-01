/**
 * Site-wide time handling: every date the site shows or computes is in Bangladesh time (Asia/Dhaka, UTC+6,
 * no daylight saving), no matter where the server runs or which country the visitor is in.
 *
 * Use these helpers instead of local-time Date methods (getHours, setHours, toLocaleDateString without
 * a timeZone, toISOString().slice(0, 10), date-fns format, ...). Works on server and in the browser.
 */
export const DHAKA_TZ = "Asia/Dhaka"
const OFFSET_MS = 6 * 60 * 60 * 1000

type DateInput = Date | string | number

const toDate = (d: DateInput) => (d instanceof Date ? d : new Date(d))

/** Calendar/clock parts of an instant in Dhaka. month is 1-12. */
export function dhakaParts(d: DateInput = new Date()) {
  const s = new Date(toDate(d).getTime() + OFFSET_MS)
  return {
    year: s.getUTCFullYear(),
    month: s.getUTCMonth() + 1,
    day: s.getUTCDate(),
    hour: s.getUTCHours(),
    minute: s.getUTCMinutes(),
    second: s.getUTCSeconds(),
    weekday: s.getUTCDay(), // 0 = Sunday
  }
}

const pad = (n: number) => String(n).padStart(2, "0")

/** yyyy-mm-dd in Dhaka (for <input type="date">, CSV dates, file names). */
export function dhakaDate(d: DateInput = new Date()): string {
  const p = dhakaParts(d)
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`
}

/** yyyy-mm-ddThh:mm in Dhaka (value of <input type="datetime-local">). */
export function dhakaDateTimeInput(d: DateInput = new Date()): string {
  const p = dhakaParts(d)
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`
}

/** Reads a datetime-local / date value typed by an admin as Dhaka time and returns the real instant. */
export function parseDhaka(value: string, opts: { endOfDay?: boolean } = {}): Date {
  const v = String(value).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T${opts.endOfDay ? "23:59:59.999" : "00:00:00.000"}+06:00`)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v)) return new Date(`${v}${v.length === 16 ? ":00" : ""}+06:00`)
  return new Date(v) // already has an explicit offset / Z
}

/** Start (00:00 Dhaka) of the Dhaka day containing `d`, shifted by `addDays`. */
export function dhakaStartOfDay(d: DateInput = new Date(), addDays = 0): Date {
  const s = new Date(toDate(d).getTime() + OFFSET_MS)
  s.setUTCHours(0, 0, 0, 0)
  s.setUTCDate(s.getUTCDate() + addDays)
  return new Date(s.getTime() - OFFSET_MS)
}

/** End (23:59:59.999 Dhaka) of the Dhaka day containing `d`. */
export function dhakaEndOfDay(d: DateInput = new Date()): Date {
  return new Date(dhakaStartOfDay(d, 1).getTime() - 1)
}

export const dhakaYear = (d: DateInput = new Date()) => dhakaParts(d).year

// ─── Display formatting ─────────────────────────────────────────────────────
type Opts = Intl.DateTimeFormatOptions

/** "Dec 2, 2026" */
export function formatDate(d: DateInput, opts: Opts = { year: "numeric", month: "short", day: "numeric" }): string {
  return toDate(d).toLocaleDateString("en-US", { timeZone: DHAKA_TZ, ...opts })
}

/** "Dec 2, 2026, 3:45 PM" */
export function formatDateTime(d: DateInput): string {
  return toDate(d).toLocaleString("en-US", {
    timeZone: DHAKA_TZ,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}

/** "3:45 PM" */
export function formatTime(d: DateInput): string {
  return toDate(d).toLocaleTimeString("en-US", { timeZone: DHAKA_TZ, hour: "numeric", minute: "2-digit", hour12: true })
}

/**
 * Makes every `toLocaleDateString / toLocaleTimeString / toLocaleString` call on a Date default to Dhaka
 * time (an explicit `timeZone` option still wins). Installed once on the server (instrumentation.ts) and in
 * the browser (DhakaTime component), so dates render identically on both and hydration never mismatches.
 */
export function installDhakaTimeDefaults() {
  const proto = Date.prototype as any
  if (proto.__dhakaPatched) return
  for (const name of ["toLocaleDateString", "toLocaleTimeString", "toLocaleString"] as const) {
    const original = proto[name] as (this: Date, ...a: any[]) => string
    proto[name] = function (this: Date, locales?: any, options?: Opts) {
      // No format asked for -> day/month/year and 12-hour clock (e.g. "02/12/2026", "01:30 AM")
      const hasLocale = locales !== undefined && locales !== null
      const hasTimeFields = !!options && ("hour" in options || "timeStyle" in options || "hour12" in options || "hourCycle" in options)
      return original.call(this, hasLocale ? locales : "en-GB", {
        timeZone: DHAKA_TZ,
        ...(hasLocale || hasTimeFields ? {} : { hour12: true }),
        ...(options || {}),
      })
    }
  }
  Object.defineProperty(proto, "__dhakaPatched", { value: true })
}
