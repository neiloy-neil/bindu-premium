import prisma from "@/lib/prisma"
import Link from "next/link"
import Image from "next/image"
import type { Metadata } from "next"
import { APP_URL } from "@/lib/appUrl"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Bundles | Bindu Premium",
  description: "Curated sets at a better price. Mix, match and save with Bindu Premium bundles.",
  alternates: { canonical: `${APP_URL}/bundles` },
}

export default async function BundlesPage() {
  const bundles = await prisma.bundle
    .findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      include: {
        items: {
          orderBy: { sortOrder: "asc" },
          include: { product: { include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } } },
        },
      },
    })
    .catch(() => [])

  return (
    <div className="bg-bindu-light-grey min-h-screen pb-24">
      <section className="pt-32 pb-12 px-4 text-center">
        <h1 className="text-4xl md:text-6xl font-heading font-bold text-bindu-navy uppercase tracking-tight mb-4">Bundles</h1>
        <p className="text-bindu-text-muted text-lg max-w-xl mx-auto">Curated sets at a better price. Mix, match and save.</p>
      </section>

      <section className="max-w-6xl mx-auto px-4">
        {bundles.length === 0 ? (
          <p className="text-center text-bindu-text-muted py-20">No bundles available right now.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {bundles.map((bundle) => {
              const original = bundle.items.reduce((s, i) => s + Number(i.product.price) * i.quantity, 0)
              const price = Number(bundle.price)
              const saving = original - price
              return (
                <Link
                  key={bundle.id}
                  href={`/bundles/${bundle.slug}`}
                  className="group block bg-white border border-bindu-border-grey overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <div className="relative aspect-square bg-bindu-light-grey overflow-hidden">
                    {bundle.image ? (
                      <Image src={bundle.image} alt={bundle.name} fill sizes="(max-width:640px) 100vw,(max-width:1024px) 50vw,33vw" className="object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="grid grid-cols-2 h-full gap-0.5">
                        {bundle.items.slice(0, 4).map((item) => (
                          <div key={item.id} className="relative overflow-hidden bg-bindu-light-grey">
                            {item.product.images[0] && (
                              <Image src={item.product.images[0].url} alt={item.product.name} fill sizes="25vw" className="object-cover" />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {saving > 0 && (
                      <div className="absolute top-3 left-3 bg-bindu-orange text-white text-xs font-bold px-2 py-1">
                        Save ৳{saving.toLocaleString()}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h2 className="font-heading font-bold text-bindu-navy text-lg group-hover:text-bindu-orange transition-colors">{bundle.name}</h2>
                    {bundle.description && <p className="text-sm text-bindu-text-muted mt-1 line-clamp-2">{bundle.description}</p>}
                    <p className="text-xs text-bindu-text-muted mt-2">{bundle.items.length} items included</p>
                    <div className="flex items-center gap-3 mt-3">
                      <span className="text-lg font-bold text-bindu-navy">৳{price.toLocaleString()}</span>
                      {original > price && <span className="text-sm text-bindu-text-muted line-through">৳{original.toLocaleString()}</span>}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
