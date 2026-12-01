import prisma from "@/lib/prisma"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { APP_URL } from "@/lib/appUrl"
import { sanitizeHtml } from "@/lib/sanitizeHtml"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const page = await prisma.page.findFirst({ where: { slug, isPublished: true } }).catch(() => null)
  if (!page) return { title: "Page not found" }
  const text = page.content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
  const description = text.slice(0, 160)
  const url = `${APP_URL}/pages/${slug}`
  const og = `${APP_URL}/api/og?title=${encodeURIComponent(page.title)}`
  return {
    title: page.title,
    description: description || undefined,
    alternates: { canonical: url },
    openGraph: { title: page.title, description: description || undefined, url, images: [{ url: og, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: page.title, images: [og] },
  }
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await prisma.page.findFirst({ where: { slug, isPublished: true } }).catch(() => null)
  if (!page) notFound()

  return (
    <div className="bg-bindu-light-grey min-h-screen">
      <div className="container mx-auto px-4 md:px-8 py-12 md:py-16 max-w-3xl">
        <h1 className="text-3xl md:text-4xl font-heading font-bold text-bindu-navy mb-8 text-balance">{page.title}</h1>
        <div
          className="prose prose-neutral max-w-none prose-headings:font-heading prose-headings:text-bindu-navy prose-a:text-bindu-orange prose-a:no-underline hover:prose-a:underline prose-img:max-w-full break-words"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(page.content) }}
        />
      </div>
    </div>
  )
}
