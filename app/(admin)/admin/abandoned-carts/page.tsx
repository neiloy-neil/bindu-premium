import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import PageHeader from "@/components/admin/PageHeader"
import AbandonedCartsClient, { type CartRow } from "./AbandonedCartsClient"

export const dynamic = "force-dynamic"

export default async function AbandonedCartsPage() {
  const session = await requireAdmin()
  if (!session) redirect("/login")

  const carts = await prisma.abandonedCart.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  })

  const emails = [...new Set(carts.map((c) => c.email).filter((e): e is string => !!e))]
  const users = emails.length
    ? await prisma.user.findMany({ where: { email: { in: emails } }, select: { email: true, abandonedCartEmailsEnabled: true } })
    : []
  const optMap = new Map(users.map((u) => [u.email, u.abandonedCartEmailsEnabled]))

  const rows: CartRow[] = carts.map((c) => {
    const items = (Array.isArray(c.items) ? c.items : []) as any[]
    return {
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      itemCount: items.length,
      itemSummary: items.map((i) => `${i.name ?? "Item"} ×${i.quantity ?? 1}`).join(", "),
      subtotal: Number(c.subtotal),
      emailsSent: [c.email1SentAt, c.email2SentAt, c.email3SentAt].filter(Boolean).length,
      recovered: !!c.recoveredAt,
      createdAt: c.createdAt.toISOString(),
      emailsEnabled: c.email && optMap.has(c.email) ? (optMap.get(c.email) as boolean) : null,
    }
  })

  const total = carts.reduce((s, c) => s + Number(c.subtotal), 0)
  const recovered = carts.filter(c => c.recoveredAt)
  const recoveredTotal = recovered.reduce((s, c) => s + Number(c.subtotal), 0)

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      <PageHeader
        title="Abandoned Carts"
        description="Carts abandoned without completing checkout."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border p-4 bg-white">
          <p className="text-sm text-muted-foreground">Total Abandoned</p>
          <p className="text-2xl font-bold mt-1">{carts.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">৳{total.toLocaleString()} at stake</p>
        </div>
        <div className="rounded-lg border p-4 bg-white">
          <p className="text-sm text-muted-foreground">Recovered</p>
          <p className="text-2xl font-bold mt-1 text-green-600">{recovered.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5">৳{recoveredTotal.toLocaleString()} recovered</p>
        </div>
        <div className="rounded-lg border p-4 bg-white">
          <p className="text-sm text-muted-foreground">Recovery Rate</p>
          <p className="text-2xl font-bold mt-1">{carts.length > 0 ? Math.round(recovered.length / carts.length * 100) : 0}%</p>
        </div>
      </div>

      <AbandonedCartsClient carts={rows} />
    </div>
  )
}
