import prisma from "@/lib/prisma"

/** Return/exchange window in days: Admin → Settings → exchange_window_days (default 7). */
export async function getExchangeWindowDays(): Promise<number> {
  const row = await prisma.setting.findUnique({ where: { key: "exchange_window_days" } }).catch(() => null)
  const n = Number(row?.value)
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 7
}
