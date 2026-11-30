import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { logAudit } from "@/lib/auditLog"
import { revalidateStoreData } from "@/lib/revalidateStore"

const MAX_IDS = 200

export async function POST(req: Request) {
  const { error, session } = await requireAdmin()
  if (error) return error

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  const ids: string[] = Array.from(new Set(Array.isArray(body?.ids) ? body.ids.filter((i: unknown) => typeof i === "string" && i) : []))
  if (body?.action !== "delete") return NextResponse.json({ error: "Unsupported action" }, { status: 400 })
  if (ids.length === 0) return NextResponse.json({ error: "No products selected" }, { status: 400 })
  if (ids.length > MAX_IDS) return NextResponse.json({ error: `Select at most ${MAX_IDS} products at a time` }, { status: 400 })

  try {
    const products = await prisma.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, _count: { select: { orderItems: true } } },
    })

    const deleted: { id: string; name: string }[] = []
    const archived: { id: string; name: string; reason: string }[] = []

    for (const p of products) {
      if (p._count.orderItems > 0) {
        archived.push({ id: p.id, name: p.name, reason: "has orders" })
        continue
      }
      try {
        await prisma.product.delete({ where: { id: p.id } })
        deleted.push({ id: p.id, name: p.name })
      } catch {
        archived.push({ id: p.id, name: p.name, reason: "linked records" })
      }
    }

    if (archived.length > 0) {
      await prisma.product.updateMany({
        where: { id: { in: archived.map((a) => a.id) } },
        data: { isActive: false },
      })
    }

    await logAudit({
      actorId: session?.user?.id,
      actorEmail: session?.user?.email,
      actorRole: (session?.user as any)?.role,
      action: "product.bulk_delete",
      entityType: "Product",
      entityId: ids.join(","),
      before: { requested: products.map((p) => p.name) },
      after: { deleted: deleted.map((d) => d.name), archived: archived.map((a) => a.name) },
    })

    revalidateStoreData("shop-filters", "nav-categories")

    return NextResponse.json({
      deleted: deleted.length,
      archived: archived.length,
      missing: ids.length - products.length,
      archivedNames: archived.map((a) => `${a.name} (${a.reason})`),
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Bulk delete failed" }, { status: 500 })
  }
}
