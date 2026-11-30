import { NextRequest, NextResponse } from "next/server"
import { requireAdmin } from "@/lib/adminAuth"
import { createAdminClient } from "@/lib/supabase"

const ALLOWED_BUCKETS = ["product-images", "category-images", "brand-images", "bundle-images", "blog-images", "banner-images"]
// Category tiles render small; banners render full-bleed and need more width.
const MAX_WIDTH_BY_BUCKET: Record<string, number> = {
  "category-images": 700,
  "banner-images": 1920,
}
const DEFAULT_MAX_WIDTH = 1200
const WEBP_QUALITY = 82
// product-images is shown both large (PDP gallery) and small (grid cards), so
// that bucket alone also gets a smaller thumbnail variant.
const THUMBNAIL_WIDTH = 720

async function compressToWebP(buffer: ArrayBuffer, bucket: string, width?: number): Promise<{ data: Buffer; contentType: string; ext: string }> {
  try {
    const sharp = (await import("sharp")).default
    const maxWidth = width ?? (MAX_WIDTH_BY_BUCKET[bucket] ?? DEFAULT_MAX_WIDTH)
    const data = await sharp(Buffer.from(buffer))
      .resize({ width: maxWidth, withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer()
    return { data, contentType: "image/webp", ext: "webp" }
  } catch {
    return { data: Buffer.from(buffer), contentType: "image/jpeg", ext: "jpg" }
  }
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin()
  if (error) return error

  try {
    const formData = await req.formData()
    const file = formData.get("file") as File
    const bucketParam = (formData.get("bucket") as string | null)?.trim()
    const BUCKET = bucketParam && ALLOWED_BUCKETS.includes(bucketParam) ? bucketParam : "product-images"

    const supabase = createAdminClient()

    // Ensure bucket exists
    const { data: buckets } = await supabase.storage.listBuckets()
    const exists = buckets?.some(b => b.name === BUCKET)
    if (!exists) {
      await supabase.storage.createBucket(BUCKET, { public: true, fileSizeLimit: 5242880 })
    }

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 })

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
    const allowed = ["jpg", "jpeg", "png", "webp", "avif"]
    if (!allowed.includes(ext)) {
      return NextResponse.json({ error: "Only JPG, PNG, WEBP, AVIF allowed" }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const { data: compressed, contentType: compressedType, ext: compressedExt } = await compressToWebP(arrayBuffer, BUCKET)

    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${compressedExt}`

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(filename, compressed, { contentType: compressedType, upsert: false, cacheControl: "31536000" })

    if (uploadError) throw uploadError

    const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(filename)

    let thumbnailUrl: string | null = null
    if (BUCKET === "product-images") {
      try {
        const { data: thumbData } = await compressToWebP(arrayBuffer, BUCKET, THUMBNAIL_WIDTH)
        const thumbFilename = `${filename.replace(/\.\w+$/, "")}-thumb.webp`
        const { error: thumbUploadError } = await supabase.storage
          .from(BUCKET)
          .upload(thumbFilename, thumbData, { contentType: "image/webp", upsert: false, cacheControl: "31536000" })
        if (!thumbUploadError) {
          thumbnailUrl = supabase.storage.from(BUCKET).getPublicUrl(thumbFilename).data.publicUrl
        }
      } catch (err) {
        console.error("Thumbnail generation failed (non-fatal)", err)
      }
    }

    return NextResponse.json({ url: publicUrl, thumbnailUrl })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
