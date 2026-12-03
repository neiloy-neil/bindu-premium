import { redirect } from "next/navigation"

// The old journal article page showed the same placeholder article for every URL. Real posts live at /blog/<slug>.
export default async function JournalArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  redirect(`/blog/${slug}`)
}
