import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { redirect } from "next/navigation"
import PageHeader from "@/components/admin/PageHeader"
import FBTClient, { type FbtPair, type FbtProduct } from "./FBTClient"

export const dynamic = "force-dynamic"

export default async function FBTPage() {
  const { error } = await requireAdmin()
  if (error) redirect("/admin/login")

  const [products, pairs] = await Promise.all([
    prisma.product
      .findMany({
        where: { isActive: true },
        select: { id: true, name: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } } },
        orderBy: { name: "asc" },
        take: 500,
      })
      .catch(() => []),
    prisma.frequentlyBoughtTogether
      .findMany({
        include: { related: { select: { id: true, name: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } } } } },
        orderBy: { sortOrder: "asc" },
      })
      .catch(() => []),
  ])

  const productRows: FbtProduct[] = products.map((p) => ({ id: p.id, name: p.name, image: p.images[0]?.url ?? null }))
  const pairRows: FbtPair[] = pairs.map((p) => ({
    id: p.id,
    productId: p.productId,
    relatedId: p.relatedId,
    sortOrder: p.sortOrder,
    related: { id: p.related.id, name: p.related.name, image: p.related.images[0]?.url ?? null },
  }))

  return (
    <div className="space-y-4">
      <PageHeader
        title="Frequently Bought Together"
        description="Choose the products suggested alongside each product. Suggestions appear on the product page, in the order you set."
      />
      <FBTClient products={productRows} initialPairs={pairRows} />
    </div>
  )
}
