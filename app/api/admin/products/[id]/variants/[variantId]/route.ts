import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { notifyStockAlerts } from "@/lib/stockAlert"

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; variantId: string }> }
) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const { id: productId, variantId } = await params
    const body = await req.json()
    const { stock, price, costPrice, comparePrice, sku } = body

    const existing = await prisma.productVariant.findUnique({
      where: { id: variantId },
    })

    if (!existing || existing.productId !== productId) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 })
    }

    const updateData: any = {}
    if (stock !== undefined) updateData.stock = Math.max(0, parseInt(stock) || 0)
    if (price !== undefined) updateData.price = price === null || price === "" ? null : Number(price)
    if (costPrice !== undefined) {
      const c = costPrice === null || costPrice === "" ? 0 : Number(costPrice)
      if (!Number.isFinite(c) || c < 0) return NextResponse.json({ error: "Invalid cost price" }, { status: 400 })
      updateData.costPrice = c
    }
    if (comparePrice !== undefined) updateData.comparePrice = comparePrice === null || comparePrice === "" ? null : Number(comparePrice)
    if (updateData.price !== undefined && updateData.price !== null && (!Number.isFinite(updateData.price) || updateData.price < 0)) {
      return NextResponse.json({ error: "Invalid price" }, { status: 400 })
    }
    if (sku !== undefined) updateData.sku = sku ? String(sku).trim() : null

    const updated = await prisma.productVariant.update({
      where: { id: variantId },
      data: updateData,
    })

    // If restocked from 0 to positive, notify waitlist
    if (existing.stock === 0 && (updateData.stock ?? 0) > 0) {
      notifyStockAlerts(variantId).catch(() => {})
    }

    revalidatePath("/admin/products")
    revalidatePath(`/admin/products/${productId}`)
    revalidatePath("/shop")
    revalidatePath("/sets")

    return NextResponse.json(updated)
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update variant" }, { status: 500 })
  }
}
