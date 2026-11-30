import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { notifyStockAlerts } from "@/lib/stockAlert"
import { revalidatePath } from "next/cache"

// POST /api/admin/inventory/bulk
// Body: { rows: [{ variantId: string, stock: number }] }
// OR multipart CSV with columns: variantId,stock
export async function POST(req: Request) {
  const { error } = await requireAdmin()
  if (error) return error

  const contentType = req.headers.get("content-type") || ""

  let rows: { variantId: string; stock: number }[] = []

  if (contentType.includes("application/json")) {
    const body = await req.json()
    rows = body.rows || []
  } else {
    // Parse CSV text body
    const text = await req.text()
    const lines = text.split("\n").map(l => l.trim()).filter(Boolean)
    const header = lines[0]?.toLowerCase()
    const startIdx = header?.includes("variantid") ? 1 : 0
    for (let i = startIdx; i < lines.length; i++) {
      const [variantId, stockStr] = lines[i].split(",").map(s => s.trim())
      const stock = parseInt(stockStr, 10)
      if (variantId && !isNaN(stock) && stock >= 0) {
        rows.push({ variantId, stock })
      }
    }
  }

  if (!rows.length) {
    return NextResponse.json({ error: "No valid rows found" }, { status: 400 })
  }

  const before = await prisma.productVariant.findMany({
    where: { id: { in: rows.map(r => r.variantId) } },
    select: { id: true, stock: true },
  })
  const prevStock = new Map(before.map(v => [v.id, v.stock]))

  const results = await Promise.allSettled(
    rows.map(({ variantId, stock }) =>
      prisma.productVariant.update({ where: { id: variantId }, data: { stock } })
    )
  )

  const succeeded = results.filter(r => r.status === "fulfilled").length
  const failedRows = rows.filter((_, i) => results[i].status === "rejected")

  // Notify back-in-stock subscribers for variants that just came back
  rows.forEach(({ variantId, stock }, i) => {
    if (results[i].status === "fulfilled" && stock > 0 && (prevStock.get(variantId) ?? 0) === 0) {
      notifyStockAlerts(variantId).catch(() => {})
    }
  })

  if (succeeded > 0) {
    revalidatePath("/")
    revalidatePath("/shop", "layout")
  }

  logAudit({
    action: "inventory.bulk_update",
    entityType: "ProductVariant",
    entityId: "bulk",
    after: { succeeded, failed: failedRows.length, total: rows.length },
  }).catch(() => {})

  return NextResponse.json({
    succeeded,
    failed: failedRows.length,
    total: rows.length,
    failedVariantIds: failedRows.map(r => r.variantId),
  })
}
