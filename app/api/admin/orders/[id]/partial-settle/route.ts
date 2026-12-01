import { NextRequest, NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { lookupCollectedFromPayouts, matchDeliveredItems, settlePartialDelivery } from "@/lib/partialDelivery"

export const dynamic = "force-dynamic"

async function loadOrder(id: string) {
  return prisma.order.findUnique({ where: { id }, include: { items: true, delivery: true } })
}

function itemsLite(order: NonNullable<Awaited<ReturnType<typeof loadOrder>>>) {
  return order.items.map((i) => ({
    id: i.id,
    quantity: i.quantity,
    price: Number(i.price),
    productName: i.productName,
    size: i.size,
    color: i.color,
  }))
}

// POST { action: "lookup" | "match" | "settle", collected?, delivered? }
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const order = await loadOrder(id)
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })

    if (body.action === "lookup") {
      const cid = order.delivery?.consignmentId
      if (!cid) return NextResponse.json({ error: "This order has no Steadfast consignment id" }, { status: 400 })
      const collected = await lookupCollectedFromPayouts(cid)
      if (collected == null) {
        return NextResponse.json({ found: false, message: "No settled payout for this parcel yet. Try again after Steadfast pays out." })
      }
      const m = matchDeliveredItems(order, itemsLite(order), collected)
      return NextResponse.json({ found: true, collected, match: m })
    }

    if (body.action === "match") {
      const collected = Number(body.collected)
      if (!Number.isFinite(collected) || collected < 0) return NextResponse.json({ error: "Enter the collected amount" }, { status: 400 })
      return NextResponse.json({ collected, match: matchDeliveredItems(order, itemsLite(order), collected) })
    }

    if (body.action === "settle") {
      const delivered: Record<string, number> = {}
      for (const it of order.items) delivered[it.id] = Number(body.delivered?.[it.id] ?? 0)
      const collected = body.collected === "" || body.collected == null ? null : Number(body.collected)
      if (collected != null && (!Number.isFinite(collected) || collected < 0)) {
        return NextResponse.json({ error: "Invalid collected amount" }, { status: 400 })
      }
      const r = await settlePartialDelivery(id, delivered, collected, "admin")
      if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 })
      revalidatePath(`/admin/orders/${id}`)
      revalidatePath("/admin/orders")
      revalidatePath(`/order/${id}`)
      return NextResponse.json({ ok: true, restocked: r.restocked })
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 })
  } catch (err: any) {
    console.error("[partial-settle]", err)
    return NextResponse.json({ error: err.message || "Failed" }, { status: 500 })
  }
}
