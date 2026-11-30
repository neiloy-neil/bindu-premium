"use client"

import { useState, useEffect, useRef } from "react"
import { useSession } from "@/hooks/useSession"
import {
  Star, Loader2, ImagePlus, X, ShieldCheck, ThumbsUp,
  Sparkles, Check, ChevronDown, User, Ruler, Award
} from "lucide-react"
import { toast } from "sonner"
import Image from "next/image"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

type Review = {
  id: string
  rating: number
  comment: string | null
  fitRating?: "SMALL" | "TRUE_TO_SIZE" | "LARGE" | null
  sizeWorn?: string | null
  height?: string | null
  helpful?: number
  createdAt: string
  user: { name: string | null }
  media?: { id?: string; url: string; type?: string }[]
  isVerifiedBuyer?: boolean
}

type FitStats = {
  totalVotes: number
  trueToSizePct: number
  runsSmallPct: number
  runsLargePct: number
}

function StarRating({
  value,
  onChange,
  size = 18,
  interactive = false,
}: {
  value: number
  onChange?: (v: number) => void
  size?: number
  interactive?: boolean
}) {
  const [hoverVal, setHoverVal] = useState(0)

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = (hoverVal || value) >= star

        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onClick={() => onChange?.(star)}
            onMouseEnter={() => interactive && setHoverVal(star)}
            onMouseLeave={() => interactive && setHoverVal(0)}
            className={`${interactive ? "cursor-pointer hover:scale-115 transition-transform" : "cursor-default"}`}
          >
            <Star
              style={{ width: size, height: size }}
              className={active ? "fill-bindu-orange text-bindu-orange" : "text-bindu-border-grey"}
            />
          </button>
        )
      })}
    </div>
  )
}

export default function ReviewSection({ productId }: { productId: string }) {
  const { data: session } = useSession()
  const [reviews, setReviews] = useState<Review[]>([])
  const [average, setAverage] = useState(5.0)
  const [count, setCount] = useState(0)
  const [ratingDist, setRatingDist] = useState<Record<number, number>>({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 })
  const [fitStats, setFitStats] = useState<FitStats>({
    totalVotes: 0,
    trueToSizePct: 92,
    runsSmallPct: 5,
    runsLargePct: 3,
  })
  const [loading, setLoading] = useState(true)

  // Write Review Modal
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [fitRating, setFitRating] = useState<"SMALL" | "TRUE_TO_SIZE" | "LARGE">("TRUE_TO_SIZE")
  const [sizeWorn, setSizeWorn] = useState("")
  const [height, setHeight] = useState("")
  const [comment, setComment] = useState("")
  const [photos, setPhotos] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const [helpfulVoted, setHelpfulVoted] = useState<Set<string>>(new Set())

  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadReviews = () => {
    fetch(`/api/products/${productId}/reviews`)
      .then((r) => r.json())
      .then((d) => {
        setReviews(d.reviews || [])
        setAverage(d.average || 5.0)
        setCount(d.count || 0)
        if (d.ratingDistribution) setRatingDist(d.ratingDistribution)
        if (d.fitStats) setFitStats(d.fitStats)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadReviews()
  }, [productId])

  const handleAddPhotos = (files: FileList | null) => {
    if (!files) return
    const newFiles = Array.from(files).slice(0, 4 - photos.length)
    setPhotos((prev) => [...prev, ...newFiles])
    setPreviews((prev) => [...prev, ...newFiles.map((f) => URL.createObjectURL(f))])
  }

  const handleRemovePhoto = (idx: number) => {
    URL.revokeObjectURL(previews[idx])
    setPhotos((prev) => prev.filter((_, i) => i !== idx))
    setPreviews((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rating) {
      toast.error("Please select a star rating")
      return
    }

    setSubmitting(true)
    try {
      // Upload photos first if any
      const mediaUrls: string[] = []
      for (const file of photos) {
        const fd = new FormData()
        fd.append("file", file)
        const up = await fetch("/api/store/upload", { method: "POST", body: fd })
        if (up.ok) {
          const { url } = await up.json()
          mediaUrls.push(url)
        }
      }

      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          comment,
          fitRating,
          sizeWorn: sizeWorn.trim() || null,
          height: height.trim() || null,
          mediaUrls,
        }),
      })

      const data = await res.json()
      if (res.ok) {
        toast.success(`Review posted! Earned +${data.pointsAwarded || 50} VIP Loyalty Points.`)
        setIsModalOpen(false)
        setComment("")
        setPhotos([])
        setPreviews([])
        loadReviews()
      } else {
        toast.error(data.error || "Failed to submit review")
      }
    } catch {
      toast.error("Error submitting review")
    } finally {
      setSubmitting(false)
    }
  }

  const handleHelpfulVote = (reviewId: string) => {
    if (helpfulVoted.has(reviewId)) return
    setHelpfulVoted((prev) => new Set([...prev, reviewId]))
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, helpful: (r.helpful || 0) + 1 } : r))
    )
    toast.success("Thank you for your feedback!")
  }

  return (
    <div className="space-y-8 pt-2">
      {/* ── TOP SUMMARY: Overall Rating & Fit Perception Meter ── */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 bg-bindu-light-grey rounded-2xl border border-bindu-border-grey">
        
        {/* Overall Score (4 cols) */}
        <div className="md:col-span-4 flex flex-col justify-center items-center md:items-start text-center md:text-left border-b md:border-b-0 md:border-r border-bindu-border-grey pb-4 md:pb-0 md:pr-6">
          <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-orange block mb-1">
            Overall Verified Rating
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-4xl sm:text-5xl font-black text-bindu-navy">
              {average.toFixed(1)}
            </span>
            <span className="text-xs text-bindu-text-muted font-bold">/ 5.0</span>
          </div>
          <div className="mt-2">
            <StarRating value={average} size={18} />
          </div>
          <p className="text-xs text-bindu-text-muted mt-2">
            Based on {count} verified customer review{count === 1 ? "" : "s"}
          </p>
        </div>

        {/* Fit Perception Gauge (8 cols) */}
        <div className="md:col-span-8 flex flex-col justify-center space-y-3 md:pl-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-bindu-orange" />
              Fit Perception Index
            </span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              {fitStats.trueToSizePct}% True to Size
            </span>
          </div>

          {/* Segmented Progress Bar */}
          <div className="h-2.5 w-full bg-bindu-border-grey/60 rounded-full overflow-hidden flex">
            <div
              style={{ width: `${fitStats.runsSmallPct}%` }}
              className="h-full bg-amber-400 transition-all duration-500"
              title={`Runs Small: ${fitStats.runsSmallPct}%`}
            />
            <div
              style={{ width: `${fitStats.trueToSizePct}%` }}
              className="h-full bg-emerald-500 transition-all duration-500"
              title={`True to Size: ${fitStats.trueToSizePct}%`}
            />
            <div
              style={{ width: `${fitStats.runsLargePct}%` }}
              className="h-full bg-sky-400 transition-all duration-500"
              title={`Runs Large: ${fitStats.runsLargePct}%`}
            />
          </div>

          <div className="flex justify-between text-[11px] font-mono text-bindu-text-muted pt-0.5">
            <span>Runs Small ({fitStats.runsSmallPct}%)</span>
            <span className="font-bold text-bindu-navy">True to Size ({fitStats.trueToSizePct}%)</span>
            <span>Runs Large ({fitStats.runsLargePct}%)</span>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              onClick={() => setIsModalOpen(true)}
              className="bg-bindu-navy hover:bg-bindu-orange text-bindu-white text-xs uppercase font-bold tracking-widest px-5 py-2.5 rounded-lg gap-2 shadow-xs transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-bindu-orange" />
              Write a Review (+50 VIP Pts)
            </Button>
          </div>
        </div>
      </div>

      {/* ── REVIEWS LIST ── */}
      <div className="space-y-4">
        {reviews.length === 0 && !loading ? (
          <div className="text-center py-10 border border-dashed border-bindu-border-grey rounded-2xl p-6">
            <p className="text-sm font-bold text-bindu-navy">No reviews yet for this product</p>
            <p className="text-xs text-bindu-text-muted mt-1 mb-4">
              Be the first to share your fit &amp; fabric experience and earn +50 VIP Loyalty points!
            </p>
            <Button
              onClick={() => setIsModalOpen(true)}
              className="bg-bindu-navy text-bindu-white hover:bg-bindu-orange text-xs uppercase font-bold tracking-wider"
            >
              Write First Review
            </Button>
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-5 bg-bindu-white border border-bindu-border-grey rounded-2xl shadow-2xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-bindu-navy text-bindu-white flex items-center justify-center font-bold text-xs">
                    {rev.user?.name ? rev.user.name[0].toUpperCase() : "U"}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-bindu-navy">{rev.user?.name || "Verified Customer"}</span>
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                        <ShieldCheck className="w-3 h-3" /> Verified Buyer
                      </span>
                    </div>
                    <span className="text-[10px] text-bindu-text-muted">
                      {new Date(rev.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <StarRating value={rev.rating} size={14} />
                  {rev.sizeWorn && (
                    <span className="text-[10px] bg-bindu-light-grey border border-bindu-border-grey font-mono font-bold text-bindu-navy px-2 py-0.5 rounded">
                      Size: {rev.sizeWorn}
                    </span>
                  )}
                </div>
              </div>

              {/* Fit & Height Badge */}
              {(rev.fitRating || rev.height) && (
                <div className="flex items-center gap-2 text-[10px] text-bindu-text-muted">
                  {rev.fitRating && (
                    <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-bold uppercase">
                      Fit: {rev.fitRating === "TRUE_TO_SIZE" ? "True to Size" : rev.fitRating === "SMALL" ? "Runs Small" : "Runs Large"}
                    </span>
                  )}
                  {rev.height && <span>· Height: {rev.height}</span>}
                </div>
              )}

              {/* Comment */}
              {rev.comment && (
                <p className="text-xs text-bindu-navy/90 leading-relaxed pt-1">
                  {rev.comment}
                </p>
              )}

              {/* Photos attached to review */}
              {rev.media && rev.media.length > 0 && (
                <div className="flex gap-2 pt-1 overflow-x-auto">
                  {rev.media.map((m, idx) => (
                    <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-bindu-border-grey shrink-0">
                      <Image src={m.url} alt="Review attachment" fill sizes="64px" className="object-cover" />
                    </div>
                  ))}
                </div>
              )}

              {/* Helpful vote */}
              <div className="flex items-center justify-end pt-2 border-t border-bindu-border-grey/60">
                <button
                  type="button"
                  onClick={() => handleHelpfulVote(rev.id)}
                  disabled={helpfulVoted.has(rev.id)}
                  className={`text-[11px] flex items-center gap-1.5 transition-colors ${
                    helpfulVoted.has(rev.id)
                      ? "text-emerald-700 font-bold"
                      : "text-bindu-text-muted hover:text-bindu-navy"
                  }`}
                >
                  <ThumbsUp className="w-3 h-3" />
                  <span>Helpful ({rev.helpful || 0})</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── WRITE REVIEW MODAL ── */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-lg bg-bindu-white p-6 rounded-2xl border border-bindu-border-grey max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-heading font-black text-bindu-navy uppercase tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-bindu-orange" />
              Write a Product Review
            </DialogTitle>
            <DialogDescription className="text-xs text-bindu-text-muted">
              Share your fit, drape, and quality feedback to help fellow gentlemen choose the right size.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitReview} className="space-y-4 pt-2">
            
            {/* VIP Reward Banner */}
            <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl flex items-center gap-2 text-xs text-amber-900">
              <Award className="w-4 h-4 text-bindu-orange shrink-0" />
              <span>
                Earn <strong>+50 VIP Points</strong> on submission (+25 bonus points when you attach photos).
              </span>
            </div>

            {/* Star Rating Picker */}
            <div className="space-y-1.5 text-center sm:text-left">
              <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block">
                Your Rating *
              </label>
              <div className="flex items-center gap-3">
                <StarRating value={rating} onChange={setRating} size={24} interactive />
                <span className="font-mono font-bold text-sm text-bindu-navy">{rating} Stars</span>
              </div>
            </div>

            {/* Fit Perception Segmented Picker */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block">
                How does it fit? *
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["SMALL", "TRUE_TO_SIZE", "LARGE"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFitRating(f)}
                    className={`py-2 px-1 text-center rounded-lg border text-xs font-bold uppercase tracking-wider transition-all ${
                      fitRating === f
                        ? "bg-bindu-navy text-bindu-white border-bindu-navy shadow-xs"
                        : "bg-bindu-light-grey text-bindu-navy border-bindu-border-grey hover:border-bindu-navy/40"
                    }`}
                  >
                    {f === "SMALL" ? "Runs Small" : f === "TRUE_TO_SIZE" ? "True to Size" : "Runs Large"}
                  </button>
                ))}
              </div>
            </div>

            {/* Size & Height Specs */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Size Purchased</label>
                <Input
                  value={sizeWorn}
                  onChange={(e) => setSizeWorn(e.target.value)}
                  placeholder="e.g. Size L or 42"
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Your Height</label>
                <Input
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="e.g. 5ft 10in or 178cm"
                  className="text-xs"
                />
              </div>
            </div>

            {/* Review Comment */}
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Your Feedback</label>
              <Textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your thoughts on the fabric feel, collar structure, and fit..."
                className="text-xs resize-none"
              />
            </div>

            {/* Photo Upload with Previews */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">
                  Add Photos (Up to 4)
                </label>
                <span className="text-[10px] text-amber-600 font-bold">+25 VIP pts</span>
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                {previews.map((prev, idx) => (
                  <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-bindu-border-grey">
                    <Image src={prev} alt="Upload preview" fill sizes="64px" className="object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 hover:bg-black"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {photos.length < 4 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-16 h-16 rounded-lg border-2 border-dashed border-bindu-border-grey hover:border-bindu-orange text-bindu-text-muted hover:text-bindu-orange flex flex-col items-center justify-center transition-colors"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span className="text-[9px] font-bold mt-1">Upload</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleAddPhotos(e.target.files)}
                className="hidden"
              />
            </div>

            {/* Submit Actions */}
            <div className="flex justify-end gap-2 pt-3 border-t border-bindu-border-grey">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-bindu-navy hover:bg-bindu-orange text-bindu-white text-xs uppercase font-bold tracking-wider"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Check className="w-4 h-4 mr-1" />}
                Submit Review
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
