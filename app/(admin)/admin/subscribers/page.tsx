import prisma from "@/lib/prisma"
import PageHeader from "@/components/admin/PageHeader"
import SubscribersClient, { type SubscriberRow } from "./SubscribersClient"

export const dynamic = "force-dynamic"

const LIMIT = 1000

export default async function SubscribersPage() {
  const [subscribers, total] = await Promise.all([
    prisma.marketingSubscriber
      .findMany({ orderBy: { createdAt: "desc" }, take: LIMIT })
      .catch(() => []),
    prisma.marketingSubscriber.count().catch(() => 0),
  ])

  const rows: SubscriberRow[] = subscribers.map((s) => ({
    id: s.id,
    email: s.email,
    name: s.name,
    provider: s.provider,
    status: s.status,
    createdAt: s.createdAt.toISOString(),
  }))

  return (
    <div className="space-y-4">
      <PageHeader
        title="Subscribers"
        description="Newsletter and marketing contacts synced from your email provider. Search, filter, opt people out and export a CSV."
      />
      <SubscribersClient data={rows} total={total} limit={LIMIT} />
    </div>
  )
}
