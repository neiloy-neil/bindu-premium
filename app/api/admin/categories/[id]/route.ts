import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/adminAuth"
import { revalidateStoreData } from "@/lib/revalidateStore"

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const { name, slug, description, image, sortOrder, isActive, parentId, showOnNavbar, showOnHomepage } = await req.json()

    if (parentId && parentId === id) {
      return NextResponse.json({ error: "A category cannot be its own parent" }, { status: 400 })
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(slug !== undefined && { slug }),
        ...(description !== undefined && { description: description || null }),
        ...(image !== undefined && { image: image || null }),
        ...(parentId !== undefined && { parentId: parentId || null }),
        ...(sortOrder !== undefined && { sortOrder }),
        ...(isActive !== undefined && { isActive }),
        ...(showOnNavbar !== undefined && { showOnNavbar }),
        ...(showOnHomepage !== undefined && { showOnHomepage }),
      },
    })
    revalidateStoreData("nav-categories", "shop-filters")
    return NextResponse.json(category)
  } catch (e: any) {
    if (e.code === "P2002") return NextResponse.json({ error: "Slug already in use" }, { status: 409 })
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdmin()
  if (error) return error
  try {
    const { id } = await params
    const count = await prisma.product.count({ where: { categoryId: id } })
    if (count > 0) return NextResponse.json({ error: `Cannot delete: ${count} product(s) still use this category` }, { status: 400 })
    // Detach child categories so they become top-level instead of breaking the FK
    await prisma.category.updateMany({ where: { parentId: id }, data: { parentId: null } })
    await prisma.category.delete({ where: { id } })
    revalidateStoreData("nav-categories", "shop-filters")
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
