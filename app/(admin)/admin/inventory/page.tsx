import prisma from "@/lib/prisma"
import { LOW_STOCK_MAX } from "@/lib/salesMetrics"
import { InventoryClient } from "./InventoryClient"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Bell } from "lucide-react"
import PageHeader from "@/components/admin/PageHeader"

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; stock?: string }>
}) {
  const sp = await searchParams
  const categoryId = sp.category
  const stockStatus = sp.stock

  const where: any = {}
  if (categoryId) {
    where.productId = {
      in: (await prisma.product.findMany({ where: { categoryId } })).map((p) => p.id),
    }
  }
  if (stockStatus) {
    if (stockStatus === "in_stock") where.stock = { gt: LOW_STOCK_MAX }
    else if (stockStatus === "low_stock") where.stock = { gt: 0, lte: LOW_STOCK_MAX }
    else if (stockStatus === "out_of_stock") where.stock = 0
  }

  const variants = await prisma.productVariant.findMany({
    where,
    include: {
      product: {
        include: {
          category: true,
        },
      },
    },
    orderBy: { stock: "asc" },
  })

  const lowStockCount = await prisma.productVariant.count({
    where: { stock: { gt: 0, lte: LOW_STOCK_MAX } },
  })

  const categories = await prisma.category.findMany()

  const stockAlerts = await prisma.stockAlert.findMany({
    where: { notified: false },
    include: { variant: { include: { product: { select: { name: true, slug: true } } } } },
    orderBy: { createdAt: "desc" },
  })

  const data = variants.map((v) => ({
    id: v.id,
    productName: v.product.name,
    categoryName: v.product.category.name,
    size: v.size,
    color: v.color,
    sku: v.sku,
    stock: v.stock,
    productId: v.productId,
    basePrice: Number(v.product.price),
    price: v.price != null ? Number(v.price) : Number(v.product.price),
    costPrice: Number(v.costPrice ?? 0),
    comparePrice: v.comparePrice != null ? Number(v.comparePrice) : null,
  }))

  return (
    <div className="space-y-4">
      <PageHeader title="Inventory" />
      <InventoryClient
        data={data}
        categories={categories}
        lowStockCount={lowStockCount}
      />

      {stockAlerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-bindu-cyan" />
              Back-in-Stock Requests ({stockAlerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y text-sm">
              {stockAlerts.map((a) => (
                <div key={a.id} className="py-3 flex flex-wrap gap-2 items-center justify-between">
                  <div>
                    <p className="font-medium">{a.variant.product.name}</p>
                    <p className="text-muted-foreground text-xs">{a.variant.size} / {a.variant.color}</p>
                  </div>
                  <p className="text-muted-foreground">{a.email}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
