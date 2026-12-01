export type PriceRange = { min: number; max: number }

/** Lowest and highest variant price, or null when every variant costs the same (or there are fewer than two). */
export function getPriceRange(product: { price?: unknown }, variants: any[] = (product as any)?.variants || []): PriceRange | null {
  const base = Number(product?.price)
  const prices = variants
    .map((v) => Number(v?.price ?? base))
    .filter((n) => Number.isFinite(n) && n > 0)
  if (prices.length < 2) return null
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  return max > min ? { min, max } : null
}

export const formatPriceRange = (r: PriceRange) => `৳${r.min.toLocaleString()} – ৳${r.max.toLocaleString()}`

/** Co-ord style products store their size as "Piece · Size" (e.g. "Top · M"). */
export const hasPieceVariants = (variants: any[]) =>
  variants.length > 0 && variants.every((v) => String(v?.size ?? "").includes(" · "))
