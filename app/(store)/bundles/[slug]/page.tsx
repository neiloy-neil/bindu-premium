import { redirect } from "next/navigation"

export default async function BundleRedirect({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  redirect(`/shop/bundle/${slug}`)
}
