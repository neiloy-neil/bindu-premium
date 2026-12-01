// Ready-made WhatsApp messages (no API needed): the admin taps one and WhatsApp opens with the text filled in.
// Pure functions, safe to import from client components.

export type WaOrder = {
  orderNumber: string
  shippingName: string
  shippingPhone: string
  total: number | string
  paymentMethod?: string
  paymentStatus?: string
  status: string
  shippingArea?: string
  delivery?: { trackingCode?: string | null; consignmentId?: string | null } | null
  partialCollectedAmount?: number | string | null
  items?: { productName: string; size?: string; color?: string; quantity: number }[]
}

export type WaTemplateKey = "confirm" | "shipped" | "delivered_review" | "cod_call" | "partial_followup" | "custom"

const SITE = "https://www.bindupremium.com"
const tk = (n: number | string) => "৳" + Math.round(Number(n)).toLocaleString("en-US")
const first = (name: string) => (name || "there").trim().split(/\s+/)[0]

function itemLines(o: WaOrder) {
  return (o.items ?? []).map((i) => `• ${i.productName}${i.size ? ` (${i.size}${i.color ? `, ${i.color}` : ""})` : ""} × ${i.quantity}`).join("\n")
}

export const WA_TEMPLATES: {
  key: WaTemplateKey
  label: string
  /** which orders the bulk queue offers this template for */
  queue: (o: WaOrder) => boolean
  build: (o: WaOrder) => string
}[] = [
  {
    key: "confirm",
    label: "Confirm order",
    queue: (o) => o.status === "PENDING",
    build: (o) =>
      `Assalamu alaikum ${first(o.shippingName)}! 👋\nThank you for ordering from *Bindu Premium*.\n\nOrder *#${o.orderNumber}*\n${itemLines(o)}\n\nTotal: *${tk(o.total)}*${
        o.paymentMethod === "COD" ? " (cash on delivery)" : ""
      }\nDelivery to: ${o.shippingArea || "your address"}\n\nPlease reply *YES* to confirm your order. 🙏`,
  },
  {
    key: "cod_call",
    label: "Can't reach you (COD)",
    queue: (o) => o.status === "PENDING" && o.paymentMethod === "COD",
    build: (o) =>
      `Hi ${first(o.shippingName)}, this is *Bindu Premium*. We tried to confirm your order *#${o.orderNumber}* (${tk(o.total)}) but couldn't reach you by phone. 📞\n\nPlease reply here or call us so we can arrange delivery. Unconfirmed orders may be cancelled after 24 hours.`,
  },
  {
    key: "shipped",
    label: "Order shipped",
    queue: (o) => o.status === "SHIPPED",
    build: (o) => {
      const code = o.delivery?.trackingCode || o.delivery?.consignmentId
      return `🚚 Good news ${first(o.shippingName)}! Your Bindu Premium order *#${o.orderNumber}* is on its way.${
        code ? `\n\nTracking code: *${code}*` : ""
      }\nTrack it here: ${SITE}/track?order=${encodeURIComponent(o.orderNumber)}\n\nPlease keep ${tk(o.total)} ready for the rider (cash on delivery).`
    },
  },
  {
    key: "delivered_review",
    label: "Delivered — ask for a review",
    queue: (o) => o.status === "DELIVERED",
    build: (o) =>
      `🎉 Hi ${first(o.shippingName)}, hope you love your Bindu Premium order *#${o.orderNumber}*!\n\nIf you have a minute, a quick review helps us a lot: ${SITE}/account/orders\n\nNeed a different size? Exchanges are easy — just reply here.`,
  },
  {
    key: "partial_followup",
    label: "Partial delivery follow-up",
    queue: (o) => o.status === "PARTIALLY_DELIVERED",
    build: (o) =>
      `Hi ${first(o.shippingName)}, this is *Bindu Premium* about order *#${o.orderNumber}*. Our courier delivered only part of your parcel${
        o.partialCollectedAmount != null ? ` and collected ${tk(o.partialCollectedAmount)}` : ""
      }. The items you didn't take are coming back to us.\n\nReply here if anything looks wrong and we'll sort it out right away.`,
  },
  {
    key: "custom",
    label: "Blank message",
    queue: () => false,
    build: (o) => `Hi ${first(o.shippingName)}, this is Bindu Premium regarding your order #${o.orderNumber}. `,
  },
]

export function waLink(phone: string, message: string): string {
  const n = phone.replace(/\D/g, "").replace(/^0/, "880").replace(/^(?!880)/, "880")
  return `https://wa.me/${n}?text=${encodeURIComponent(message)}`
}

/** Order tag that records "this template was already sent for this order". */
export const waSentTag = (key: WaTemplateKey) => `wa:${key}`
