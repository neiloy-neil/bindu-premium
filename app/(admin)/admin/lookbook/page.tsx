import prisma from "@/lib/prisma"
import PageHeader from "@/components/admin/PageHeader"
import { LookbookAdminClient } from "./LookbookAdminClient"
import { DEFAULT_LOOKS } from "@/app/api/admin/lookbook/route"

export const dynamic = "force-dynamic"

export default async function AdminLookbookPage() {
  const [setting, products] = await Promise.all([
    prisma.setting.findUnique({ where: { key: "curated_lookbooks" } }).catch(() => null),
    prisma.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        images: { select: { url: true }, take: 1 },
        category: { select: { name: true } },
        variants: { select: { id: true, size: true, color: true, stock: true } },
      },
      take: 60,
      orderBy: { createdAt: "desc" },
    }).catch(() => []),
  ])

  let initialLooks = DEFAULT_LOOKS
  if (setting?.value) {
    try {
      const parsed = JSON.parse(setting.value)
      if (Array.isArray(parsed) && parsed.length > 0) {
        initialLooks = parsed
      }
    } catch {
      initialLooks = DEFAULT_LOOKS
    }
  }

  return (
    <div className="flex-1 space-y-6">
      <PageHeader
        title="Editorial Lookbook & Hotspot Curator"
        description="Design interactive 'Shop The Look' campaigns with visual click-to-pin hotspot tagging and bundle discounts."
      />
      <LookbookAdminClient
        initialLooks={initialLooks}
        catalogProducts={products.map((p: any) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          price: Number(p.price),
          image: p.images?.[0]?.url || "/placeholder.svg",
          category: p.category?.name || "Apparel",
          sizes: Array.from(new Set(p.variants.map((v: any) => v.size).filter(Boolean))),
        }))}
      />
    </div>
  )
}
