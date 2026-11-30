import prisma from "@/lib/prisma"
import PageHeader from "@/components/admin/PageHeader"
import BannersClient, { type BannerRow } from "./BannersClient"

export const dynamic = "force-dynamic"

export default async function BannersPage() {
  const banners = await prisma.banner.findMany({ orderBy: { sortOrder: "asc" } }).catch(() => [])

  const rows: BannerRow[] = banners.map((b) => ({
    id: b.id,
    title: b.title,
    image: b.image,
    link: b.link,
    isActive: b.isActive,
    sortOrder: b.sortOrder,
  }))

  return (
    <div className="space-y-4">
      <PageHeader
        title="Banners"
        description="Promotional banner images with a link and display order. The lowest sort order is the primary banner."
      />
      <div className="rounded-lg border border-bindu-orange/40 bg-bindu-orange/5 px-4 py-3 text-sm text-bindu-navy">
        Heads-up: the storefront does not display these banners yet. The homepage hero currently uses the Winter 26/27 photos set in code.
      </div>
      <BannersClient data={rows} />
    </div>
  )
}
