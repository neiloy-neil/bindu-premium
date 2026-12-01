"use client"

import { useEffect, useRef } from "react"
import { useCartStore } from "@/store/useCartStore"
import { trackInitiateCheckout } from "@/lib/analytics"

/** Fires the InitiateCheckout pixel/GA event and the funnel "checkout_start" event once per checkout visit. */
export default function TrackCheckoutStart() {
  const items = useCartStore((s) => s.items)
  const fired = useRef(false)

  useEffect(() => {
    if (fired.current || items.length === 0) return
    fired.current = true
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "checkout_start" }),
    }).catch(() => {})
    trackInitiateCheckout({
      value: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      items: items.map((i) => ({ productId: i.productId, variantSku: i.variantId, name: i.name, price: i.price, quantity: i.quantity })),
    })
  }, [items])

  return null
}
