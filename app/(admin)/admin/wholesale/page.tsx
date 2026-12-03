import prisma from "@/lib/prisma"
import { WholesaleManagerClient } from "./WholesaleManagerClient"
import { toQuotation } from "@/lib/wholesale/data"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Wholesale & Stockist Proformas | Bindu Premium Admin",
  description: "B2B Wholesale management, custom negotiated proforma invoices, and bulk purchasing.",
}

export default async function WholesaleAdminPage() {
  const [quotes, products] = await Promise.all([
    prisma.wholesaleQuote.findMany({ orderBy: { createdAt: "desc" } }).catch(() => []),
    // Real catalogue only: active products and the sizes they are actually sold in
    prisma.product
      .findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, price: true, variants: { select: { sku: true, size: true } } },
      })
      .catch(() => []),
  ])

  const catalogue = products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.variants[0]?.sku?.replace(/-[^-]+$/, "") || p.id.slice(0, 8).toUpperCase(),
    retail: Number(p.price),
    sizes: Array.from(new Set(p.variants.map((v) => v.size))).filter(Boolean),
  }))

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-300">
      <WholesaleManagerClient initialQuotes={quotes.map(toQuotation)} products={catalogue} />
    </div>
  )
}
