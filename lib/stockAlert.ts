import prisma from "@/lib/prisma"
import { sendBackInStockAlert } from "@/lib/email"

// Call this after increasing a variant's stock from 0 → positive
export async function notifyStockAlerts(variantId: string) {
  const alerts = await prisma.stockAlert.findMany({
    where: { variantId, notified: false },
    include: { variant: { include: { product: { select: { name: true, slug: true } } } } },
  })
  if (alerts.length === 0) return

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.bindupremiumbd.com"
  const variant = alerts[0].variant
  const product = variant.product
  const variantLabel = [variant.size, variant.color].filter(Boolean).join(" / ")
  const productUrl = `${siteUrl}/shop/${product.slug}`

  await Promise.allSettled(
    alerts.map((alert) =>
      sendBackInStockAlert({ to: alert.email, productName: product.name, variantLabel, productUrl })
    )
  )

  await prisma.stockAlert.updateMany({
    where: { variantId, notified: false },
    data: { notified: true },
  })
}
