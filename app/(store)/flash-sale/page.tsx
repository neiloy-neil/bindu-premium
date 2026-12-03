import Image from "next/image"
import Link from "next/link"
import prisma from "@/lib/prisma"
import { Button } from "@/components/premium/Button"
import { CountdownTimer } from "@/components/premium/CountdownTimer"
import { applyFlashSaleDiscount, type ActiveFlashSale } from "@/lib/flashSale"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Flash Sale | Bindu Premium",
  description: "Limited-time prices on Bindu Premium pieces.",
}

/** Real data only: live flash sales from Admin → Flash Sales, and products that are active and in stock. */
export default async function FlashSalePage() {
  const now = new Date()
  const sales = await prisma.flashSale
    .findMany({
      where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
      orderBy: { endsAt: "asc" },
    })
    .catch(() => [])

  if (sales.length === 0) {
    return (
      <div className="bg-bindu-light-grey min-h-screen flex items-center justify-center px-4 pt-32 pb-32 text-center">
        <div className="max-w-xl space-y-6">
          <h1 className="text-4xl md:text-6xl font-heading font-black text-bindu-navy uppercase tracking-tight">No flash sale right now</h1>
          <p className="text-bindu-text-muted">Our next limited-time offer will appear here. In the meantime, browse the latest pieces.</p>
          <Link href="/shop">
            <Button className="bg-bindu-navy hover:bg-bindu-orange text-white h-14 px-12 text-sm uppercase tracking-widest font-bold">Shop now</Button>
          </Link>
        </div>
      </div>
    )
  }

  const sitewide = sales.find((s) => s.scope === "SITEWIDE")
  const productIds = sales.filter((s) => s.scope === "PRODUCT" && s.productId).map((s) => s.productId!)
  const categoryIds = sales.filter((s) => s.scope === "CATEGORY" && s.categoryId).map((s) => s.categoryId!)

  const products = await prisma.product
    .findMany({
      where: {
        isActive: true,
        variants: { some: { stock: { gt: 0 } } }, // never advertise something that can't be bought
        ...(sitewide ? {} : { OR: [{ id: { in: productIds } }, { categoryId: { in: categoryIds } }] }),
      },
      take: 24,
      orderBy: { createdAt: "desc" },
      include: { images: { take: 1, orderBy: { sortOrder: "asc" } } },
    })
    .catch(() => [])

  const rows = products
    .map((p) => {
      const sale = sales.find((s) => s.scope === "PRODUCT" && s.productId === p.id) ?? sales.find((s) => s.scope === "CATEGORY" && s.categoryId === p.categoryId) ?? sitewide
      if (!sale) return null
      const active: ActiveFlashSale = { id: sale.id, name: sale.name, discountType: sale.discountType, discountValue: Number(sale.discountValue), endsAt: sale.endsAt }
      return { p, sale, salePrice: applyFlashSaleDiscount(Number(p.price), active) }
    })
    .filter((r): r is NonNullable<typeof r> => !!r)

  const lead = sales[0]
  const label =
    lead.discountType === "PERCENTAGE" ? `${Number(lead.discountValue)}% off` : `৳${Number(lead.discountValue).toLocaleString()} off`

  return (
    <div className="bg-bindu-light-grey min-h-screen pb-32">
      <section className="relative w-full flex flex-col items-center justify-center px-4 pt-40 pb-20 text-center">
        <div className="inline-block border-2 border-bindu-orange text-bindu-orange px-6 py-2 text-sm font-bold uppercase tracking-[0.3em] mb-10 bg-bindu-white">Flash Sale</div>
        <h1 className="text-5xl md:text-8xl font-heading font-black text-bindu-navy uppercase tracking-tighter leading-none mb-6">{lead.name}</h1>
        <p className="text-xl md:text-2xl text-bindu-text-muted font-medium max-w-2xl mx-auto mb-12 uppercase tracking-widest">{label} select pieces</p>
        <div className="bg-white border border-bindu-border-grey p-8 md:p-12 max-w-4xl w-full shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-bindu-orange mb-8">Offer Ends In</h3>
          <CountdownTimer targetDate={lead.endsAt.toISOString()} />
        </div>
      </section>

      <section className="py-16 px-4 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-12 border-b border-bindu-border-grey pb-6">
          <h2 className="text-3xl font-heading font-bold text-bindu-navy uppercase tracking-tight">Flash Sale Pieces</h2>
          <span className="text-bindu-orange font-bold text-sm uppercase tracking-widest">While stock lasts</span>
        </div>

        {rows.length === 0 ? (
          <p className="text-center text-bindu-text-muted">Everything in this sale is currently sold out.</p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
            {rows.map(({ p, salePrice }) => (
              <Link key={p.id} href={`/shop/${p.slug}`} className="group block bg-white border border-bindu-border-grey hover:border-bindu-navy transition-colors">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-bindu-light-grey">
                  {p.images[0]?.url && (
                    <Image src={p.images[0].url} alt={p.name} fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover group-hover:scale-105 transition-transform duration-700" />
                  )}
                  <div className="absolute top-3 right-3 bg-bindu-orange text-white text-xs font-bold px-3 py-1 uppercase tracking-widest">Sale</div>
                </div>
                <div className="p-4 sm:p-6">
                  <h3 className="font-bold text-bindu-navy uppercase tracking-wider mb-2 line-clamp-1">{p.name}</h3>
                  <div className="flex items-center gap-3">
                    <span className="text-bindu-orange font-bold">৳{salePrice.toLocaleString()}</span>
                    <span className="text-bindu-text-muted line-through text-sm">৳{Number(p.price).toLocaleString()}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
