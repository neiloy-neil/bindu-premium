// Client-side analytics helpers — GA4 + Meta Pixel.
// All functions are no-ops if scripts aren't loaded.

declare global {
  interface Window {
    gtag?: (...args: any[]) => void
    fbq?: (...args: any[]) => void
    __fbqPending?: any[][]
    __gtagPending?: any[][]
  }
}

// The GA4 and Meta Pixel scripts are injected after the page hydrates, so an event fired on first
// load can run before they exist. Queue it; components/Analytics.tsx flushes the queue once loaded.
export function fbqSafe(...args: any[]) {
  if (typeof window === "undefined") return
  if (typeof window.fbq === "function") window.fbq(...args)
  else (window.__fbqPending = window.__fbqPending || []).push(args)
}

export function gtagSafe(...args: any[]) {
  if (typeof window === "undefined") return
  if (typeof window.gtag === "function") window.gtag(...args)
  else (window.__gtagPending = window.__gtagPending || []).push(args)
}

export function trackViewContent(product: {
  id: string
  name: string
  price: number
  category?: string
  sku?: string
}) {
  if (typeof window === "undefined") return

  gtagSafe("event", "view_item", {
    currency: "BDT",
    value: product.price,
    items: [{ item_id: product.id, item_name: product.name, item_category: product.category, price: product.price, quantity: 1 }],
  })

  // No variant is chosen yet, so report the product group; Meta matches it to the catalog's item_group_id.
  // With a SKU we can match the exact catalog item instead.
  fbqSafe("track", "ViewContent", {
    content_ids: [product.sku || product.id],
    content_type: product.sku ? "product" : "product_group",
    content_name: product.name,
    content_category: product.category || "",
    contents: [{ id: product.sku || product.id, quantity: 1, item_price: product.price }],
    value: product.price,
    currency: "BDT",
  })
}

export function trackAddToCart(item: {
  productId: string
  variantSku?: string
  name: string
  price: number
  quantity: number
  size: string
  color: string
  category?: string
}) {
  if (typeof window === "undefined") return

  gtagSafe("event", "add_to_cart", {
    currency: "BDT",
    value: item.price * item.quantity,
    items: [{ item_id: item.productId, item_name: item.name, item_category: item.category, price: item.price, quantity: item.quantity }],
  })

  fbqSafe("track", "AddToCart", {
    content_ids: [item.variantSku || item.productId],
    content_type: "product",
    content_name: item.name,
    contents: [{ id: item.variantSku || item.productId, quantity: item.quantity, item_price: item.price }],
    value: item.price * item.quantity,
    currency: "BDT",
  })
}

export function trackInitiateCheckout(cart: {
  value: number
  items: { productId: string; variantSku?: string; name: string; price: number; quantity: number }[]
}) {
  if (typeof window === "undefined") return

  gtagSafe("event", "begin_checkout", {
    currency: "BDT",
    value: cart.value,
    items: cart.items.map((i) => ({ item_id: i.productId, item_name: i.name, price: i.price, quantity: i.quantity })),
  })

  fbqSafe("track", "InitiateCheckout", {
    content_ids: cart.items.map((i) => i.variantSku || i.productId),
    content_type: "product",
    contents: cart.items.map((i) => ({ id: i.variantSku || i.productId, quantity: i.quantity, item_price: i.price })),
    value: cart.value,
    currency: "BDT",
    num_items: cart.items.reduce((s, i) => s + i.quantity, 0),
  })
}

export function trackPurchase(order: {
  id: string
  orderNumber: string
  total: number
  items: { productId: string; variantSku?: string; name: string; price: number; quantity: number }[]
}) {
  if (typeof window === "undefined") return

  gtagSafe("event", "purchase", {
    transaction_id: order.orderNumber,
    currency: "BDT",
    value: order.total,
    items: order.items.map((i) => ({ item_id: i.productId, item_name: i.name, price: i.price, quantity: i.quantity })),
  })

  // eventID matches the CAPI event_id so Meta deduplicates browser + server signals
  fbqSafe("track", "Purchase", {
    value: order.total,
    currency: "BDT",
    content_ids: order.items.map((i) => i.variantSku || i.productId),
    content_type: "product",
    contents: order.items.map((i) => ({ id: i.variantSku || i.productId, quantity: i.quantity, item_price: i.price })),
    num_items: order.items.reduce((s, i) => s + i.quantity, 0),
  }, { eventID: order.id })
}

export function trackSearch(query: string) {
  if (typeof window === "undefined") return

  gtagSafe("event", "search", { search_term: query })

  fbqSafe("track", "Search", {
    search_string: query,
    currency: "BDT",
  })
}

export function trackAddToWishlist(item: { id: string; name: string; price: number; category?: string }) {
  if (typeof window === "undefined") return

  gtagSafe("event", "add_to_wishlist", {
    currency: "BDT",
    value: item.price,
    items: [{ item_id: item.id, item_name: item.name, item_category: item.category, price: item.price }],
  })

  fbqSafe("track", "AddToWishlist", {
    content_ids: [item.id],
    content_type: "product_group",
    content_name: item.name,
    content_category: item.category,
    currency: "BDT",
    value: item.price,
  })
}

export function trackAddPaymentInfo(value: number) {
  if (typeof window === "undefined") return

  gtagSafe("event", "add_payment_info", {
    currency: "BDT",
    value,
  })

  fbqSafe("track", "AddPaymentInfo", {
    currency: "BDT",
    value,
  })
}

export function trackCompleteRegistration() {
  if (typeof window === "undefined") return

  gtagSafe("event", "sign_up", { method: "email" })

  fbqSafe("track", "CompleteRegistration", {
    content_name: "Account Registration",
    status: 1,
    currency: "BDT",
    value: 0,
  })
}
