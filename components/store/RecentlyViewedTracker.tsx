"use client"
import { useEffect } from "react"
import { useRecentlyViewed, RecentProduct } from "@/hooks/useRecentlyViewed"

export function RecentlyViewedTracker({ product }: { product: RecentProduct }) {
  const { addItem } = useRecentlyViewed()
  useEffect(() => {
    addItem(product)
    // Fire funnel event
    fetch("/api/store/funnel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "product_view", productId: product.id, value: product.price }),
    }).catch(() => {})
    // Per-product view row (admin product analytics: views + conversion). One per page view, anonymous session id.
    let sessionId: string | undefined
    try {
      sessionId = sessionStorage.getItem("bindu_sid") || undefined
      if (!sessionId) {
        sessionId = Math.random().toString(36).slice(2) + Date.now().toString(36)
        sessionStorage.setItem("bindu_sid", sessionId)
      }
    } catch { /* storage blocked: record the view without a session id */ }
    fetch("/api/store/product-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id, sessionId }),
    }).catch(() => {})
    // ViewContent for the pixel is fired by ViewContentTracker; firing it here too double-counted views
  }, [product.id])
  return null
}
