"use client"

import { useState } from "react"
import { X, ChevronLeft, ChevronRight, Star, ShieldCheck, Camera, Sparkles } from "lucide-react"
import Image from "next/image"

type ReviewWithMedia = {
  id: string
  userId?: string
  rating: number
  comment: string | null
  fitRating?: string | null
  sizeWorn?: string | null
  height?: string | null
  user?: { name: string | null }
  media: { id: string; url: string; type: string }[]
}

export default function ReviewMediaGallery({ reviews = [] }: { reviews: ReviewWithMedia[] }) {
  const allMedia = reviews.flatMap((r) =>
    r.media.map((m) => ({
      ...m,
      reviewerName: r.user?.name || "Verified Buyer",
      rating: r.rating,
      comment: r.comment || "",
      sizeWorn: r.sizeWorn,
      height: r.height,
      fitRating: r.fitRating,
    }))
  )

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)

  if (allMedia.length === 0) return null

  const prev = () => setLightboxIdx((i) => (i !== null ? Math.max(0, i - 1) : null))
  const next = () => setLightboxIdx((i) => (i !== null ? Math.min(allMedia.length - 1, i + 1) : null))

  return (
    <div className="mb-8 pt-2">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-bold uppercase tracking-widest text-bindu-navy flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-bindu-orange" />
          Customer Photos ({allMedia.length})
        </p>
        <span className="text-[10px] text-bindu-text-muted">Tap to view look &amp; size details</span>
      </div>

      {/* Clean Horizontal Scrollable Photo Row */}
      <div className="flex gap-3 overflow-x-auto pb-3 pt-1 scrollbar-none">
        {allMedia.map((m, idx) => (
          <button
            key={m.id || idx}
            type="button"
            onClick={() => setLightboxIdx(idx)}
            className="group relative shrink-0 w-24 h-28 sm:w-28 sm:h-32 rounded-xl overflow-hidden border border-bindu-border-grey hover:border-bindu-orange shadow-2xs hover:shadow-md transition-all duration-300"
          >
            <Image
              src={m.url}
              alt={`Review photo by ${m.reviewerName}`}
              fill
              sizes="112px"
              className="object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2">
              <div className="flex text-amber-400">
                {[...Array(m.rating)].map((_, i) => (
                  <Star key={i} className="w-2.5 h-2.5 fill-current" />
                ))}
              </div>
              <span className="text-[9px] font-bold text-white truncate mt-0.5">{m.reviewerName}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Clean Fullscreen Zoom Lightbox */}
      {lightboxIdx !== null && allMedia[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-bindu-navy/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setLightboxIdx(null)}
        >
          {/* Close Button */}
          <button
            onClick={() => setLightboxIdx(null)}
            className="absolute top-5 right-5 text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors z-10"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Navigation Arrows */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              prev()
            }}
            className="absolute left-4 sm:left-8 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-20 z-10"
            disabled={lightboxIdx === 0}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          {/* Lightbox Content Modal */}
          <div
            className="max-w-xl w-full bg-bindu-white rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] border border-white/20 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Image Preview */}
            <div className="relative aspect-[4/5] sm:aspect-square w-full bg-bindu-light-grey overflow-hidden">
              <Image
                src={allMedia[lightboxIdx].url}
                alt="Review detail"
                fill
                sizes="(max-width: 640px) 100vw, 600px"
                className="object-contain"
              />
            </div>

            {/* Review Info Card */}
            <div className="p-4 sm:p-5 bg-bindu-white border-t border-bindu-border-grey space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-bindu-navy">
                      {allMedia[lightboxIdx].reviewerName}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">
                      <ShieldCheck className="w-3 h-3" /> Verified Buyer
                    </span>
                  </div>
                  <div className="flex text-bindu-orange mt-1">
                    {[...Array(allMedia[lightboxIdx].rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                </div>

                {allMedia[lightboxIdx].sizeWorn && (
                  <span className="bg-bindu-light-grey border border-bindu-border-grey px-2.5 py-1 rounded text-xs font-mono font-bold text-bindu-navy">
                    Size: {allMedia[lightboxIdx].sizeWorn}
                  </span>
                )}
              </div>

              {allMedia[lightboxIdx].comment && (
                <p className="text-xs text-bindu-text-muted leading-relaxed pt-1">
                  &quot;{allMedia[lightboxIdx].comment}&quot;
                </p>
              )}
            </div>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation()
              next()
            }}
            className="absolute right-4 sm:right-8 text-white/80 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-20 z-10"
            disabled={lightboxIdx === allMedia.length - 1}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  )
}
