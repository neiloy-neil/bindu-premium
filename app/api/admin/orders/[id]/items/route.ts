import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"

async function recalcTotal(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true }
  })
  if (!order) return
  const subtotal = order.items.reduce((s, i) => s + Number(i.price) * i.quantity, 0)
  const total = subtotal + Number(order.shippingCharge) + Number(order.giftWrapCharge) - Number(order.discount)
  await prisma.order.update({ where: { id: orderId }, data: { subtotal, total } })
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireAdmin()
  if (error) return error
  const { id } = await params
  const { variantId, quantity, price } = await req.json()
  try {
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true }
    })
    if (!variant) return NextResponse.json({ error: "Variant not found" }, { status: 404 })
    const unitPrice = price ?? Number(variant.price ?? variant.product.price)

    const item = await prisma.orderItem.create({
      data: {
        orderId: id,
        productId: variant.productId,
        variantId,
        quantity,
        price: unitPrice,
        productName: variant.product.name,
        size: variant.size,
        color: variant.color,
      }
    })
    await prisma.productVariant.update({ where: { id: variantId }, data: { stock: { decrement: quantity } } })
    await recalcTotal(id)
    await prisma.auditLog.create({
      data: { action: "order.item_added", entityType: "Order", entityId: id, actorId: session?.user?.id, after: { variantId, quantity, price: unitPrice } }
    })
    return NextResponse.json(item)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// Berber-style full replace: body { items: [...], shippingCharge?, discount?, note? }.
async function replaceAllItems(id: string, body: any) {
  const { items, shippingCharge, discount, note } = body

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Order must contain at least one item." }, { status: 400 })
  }

  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } })
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })

  if (["SHIPPED", "DELIVERED", "PARTIALLY_DELIVERED", "CANCELLED"].includes(order.status)) {
    return NextResponse.json(
      { error: `Cannot edit items for an order that is already ${order.status}.` },
      { status: 400 }
    )
  }

  await prisma.$transaction(
    async (tx) => {
      const oldVariantQtyMap: Record<string, number> = {}
      for (const item of order.items) {
        oldVariantQtyMap[item.variantId] = (oldVariantQtyMap[item.variantId] || 0) + item.quantity
      }
      const newVariantQtyMap: Record<string, number> = {}
      for (const item of items) {
        newVariantQtyMap[item.variantId] = (newVariantQtyMap[item.variantId] || 0) + Number(item.quantity)
      }
      const allVariantIds = Array.from(new Set([...Object.keys(oldVariantQtyMap), ...Object.keys(newVariantQtyMap)]))

      await Promise.all(
        allVariantIds.map((vId) => {
          const delta = (newVariantQtyMap[vId] || 0) - (oldVariantQtyMap[vId] || 0)
          if (delta === 0) return Promise.resolve()
          return tx.productVariant.update({ where: { id: vId }, data: { stock: { decrement: delta } } })
        })
      )

      await tx.orderItem.deleteMany({ where: { orderId: id } })
      await Promise.all(
        items.map((item: any) =>
          tx.orderItem.create({
            data: {
              orderId: id,
              productId: item.productId,
              variantId: item.variantId,
              productName: item.productName,
              size: item.size || "Standard",
              color: item.color || "Default",
              quantity: Number(item.quantity),
              price: Number(item.price),
            },
          })
        )
      )

      const subtotal = items.reduce((sum: number, it: any) => sum + Number(it.price) * Number(it.quantity), 0)
      const finalShippingCharge = shippingCharge !== undefined ? Number(shippingCharge) : Number(order.shippingCharge)
      const finalDiscount = discount !== undefined ? Number(discount) : Number(order.discount)
      const total = Math.max(0, subtotal + finalShippingCharge - finalDiscount)

      await tx.order.update({
        where: { id },
        data: { subtotal, shippingCharge: finalShippingCharge, discount: finalDiscount, total },
      })

      const itemSummary = items
        .map((i: any) => `${i.productName} (${i.size}/${i.color}) x${i.quantity}`)
        .join(", ")
      await tx.orderStatusLog.create({
        data: {
          orderId: id,
          status: order.status,
          note: `Admin modified items (${note ? `${note} · ` : ""}${itemSummary}). New total: ৳${total.toLocaleString()}`,
        },
      })
    },
    { maxWait: 10000, timeout: 30000 }
  )

  const updatedOrder = await prisma.order.findUnique({
    where: { id },
    include: {
      user: true,
      address: true,
      items: { include: { product: { include: { images: true } }, variant: true } },
      payment: true,
      delivery: true,
      statusLogs: { orderBy: { createdAt: "desc" } },
    },
  })

  revalidatePath(`/admin/orders`)
  revalidatePath(`/admin/orders/${id}`)
  revalidatePath(`/order/${id}/invoice`)

  return NextResponse.json(updatedOrder)
}

// PUT handles both shapes: { items: [...] } replaces the whole order (Berber),
// { itemId, quantity } updates a single line (Bindu).
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireAdmin()
  if (error) return error
  const { id } = await params
  const body = await req.json()

  try {
    if (Array.isArray(body.items)) return await replaceAllItems(id, body)

    const { itemId, quantity } = body
    const existing = await prisma.orderItem.findUnique({ where: { id: itemId } })
    if (!existing) return NextResponse.json({ error: "Item not found" }, { status: 404 })
    const delta = quantity - existing.quantity
    await prisma.orderItem.update({ where: { id: itemId }, data: { quantity } })
    await prisma.productVariant.update({ where: { id: existing.variantId }, data: { stock: { decrement: delta } } })
    await recalcTotal(id)
    await prisma.auditLog.create({
      data: { action: "order.item_updated", entityType: "Order", entityId: id, actorId: session?.user?.id, before: { quantity: existing.quantity }, after: { quantity } }
    })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, session } = await requireAdmin()
  if (error) return error
  const { id } = await params
  const { itemId } = await req.json()
  try {
    const existing = await prisma.orderItem.findUnique({ where: { id: itemId } })
    if (!existing) return NextResponse.json({ error: "Item not found" }, { status: 404 })
    const itemCount = await prisma.orderItem.count({ where: { orderId: id } })
    if (itemCount <= 1) return NextResponse.json({ error: "Cannot remove last item" }, { status: 400 })
    await prisma.orderItem.delete({ where: { id: itemId } })
    await prisma.productVariant.update({ where: { id: existing.variantId }, data: { stock: { increment: existing.quantity } } })
    await recalcTotal(id)
    await prisma.auditLog.create({
      data: { action: "order.item_removed", entityType: "Order", entityId: id, actorId: session?.user?.id, before: { variantId: existing.variantId, quantity: existing.quantity } }
    })
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
