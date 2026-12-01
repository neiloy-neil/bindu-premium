"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Star, Check, X, Trash2, ExternalLink, CheckCheck, ShieldCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Image from "next/image"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type Review = {
  id: string
  rating: number
  comment: string | null
  isApproved: boolean
  helpful: number
  createdAt: string
  user: { name: string | null; email: string | null }
  product: { name: string; slug: string }
  media: { url: string; type: string }[]
  verifiedPurchase?: boolean
}

function Stars({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5">
      {[1,2,3,4,5].map(n => (
        <Star key={n} className={`w-3.5 h-3.5 ${n <= value ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`} />
      ))}
    </span>
  )
}

export default function ReviewsClient({ initialReviews, pendingCount = 0 }: { initialReviews: Review[]; pendingCount?: number }) {
  const router = useRouter()
  const [reviews, setReviews] = useState<Review[]>(initialReviews)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)

  async function approveAll() {
    setBulkBusy(true)
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approveAllPending" }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(d.error || "Failed")
      setReviews(prev => prev.map(r => ({ ...r, isApproved: true })))
      toast.success(`Approved ${d.count} review${d.count === 1 ? "" : "s"}`)
      setConfirmOpen(false)
      router.refresh()
    } catch (e: any) { toast.error(e.message) } finally { setBulkBusy(false) }
  }

  async function act(id: string, action: "approve" | "reject" | "delete") {
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      setReviews(prev => prev.filter(r => r.id !== id))
      toast.success(action === "approve" ? "Approved" : action === "reject" ? "Rejected" : "Deleted")
      router.refresh()
    } catch (e: any) { toast.error(e.message) }
  }

  return (
    <div className="space-y-4">
      {pendingCount > 0 && (
        <div className="flex justify-end">
          <Button size="sm" variant="outline" onClick={() => setConfirmOpen(true)} className="gap-1.5">
            <CheckCheck className="h-4 w-4" /> Approve all pending ({pendingCount})
          </Button>
        </div>
      )}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-[calc(100%-1rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Approve all pending reviews?</DialogTitle>
            <DialogDescription>
              This publishes all {pendingCount} pending review{pendingCount === 1 ? "" : "s"} on the storefront without individual moderation.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={bulkBusy}>Cancel</Button>
            <Button onClick={approveAll} disabled={bulkBusy}>{bulkBusy ? "Approving..." : "Approve all"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {reviews.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border rounded-lg bg-muted/20">
          No reviews found.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map(r => (
            <div key={r.id} className="border rounded-lg bg-white p-5 space-y-3">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Stars value={r.rating} />
                    <Badge variant={r.isApproved ? "default" : "secondary"}>
                      {r.isApproved ? "Approved" : "Pending"}
                    </Badge>
                    {r.verifiedPurchase && (
                      <Badge variant="outline" className="gap-1 border-green-600 text-green-700">
                        <ShieldCheck className="h-3 w-3" /> Verified purchase
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm font-medium">{r.user.name || "Anonymous"}</p>
                  <p className="text-xs text-muted-foreground">{r.user.email}</p>
                </div>
                <a
                  href={`/shop/${r.product.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-blue-600 hover:underline flex items-center gap-1"
                >
                  {r.product.name} <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {r.comment && (
                <p className="text-sm text-gray-700 bg-muted/30 rounded p-3">{r.comment}</p>
              )}

              {r.media.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {r.media.map((m, i) => (
                    <a key={i} href={m.url} target="_blank" rel="noopener noreferrer"
                      className="relative w-16 h-16 rounded border overflow-hidden hover:opacity-80 transition-opacity">
                      <Image src={m.url} alt="review media" fill sizes="64px" className="object-cover" />
                    </a>
                  ))}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                {!r.isApproved && (
                  <Button size="sm" onClick={() => act(r.id, "approve")} className="bg-green-600 hover:bg-green-700 text-white gap-1">
                    <Check className="w-3.5 h-3.5" /> Approve
                  </Button>
                )}
                {r.isApproved && (
                  <Button size="sm" variant="outline" onClick={() => act(r.id, "reject")} className="gap-1">
                    <X className="w-3.5 h-3.5" /> Unapprove
                  </Button>
                )}
                <Button size="sm" variant="destructive" onClick={() => act(r.id, "delete")} className="gap-1">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
