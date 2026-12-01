"use client"

import { useEffect, useRef, useState } from "react"
import { MessageCircle, ChevronDown, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { WA_TEMPLATES, waLink, waSentTag, type WaOrder, type WaTemplateKey } from "@/lib/whatsappTemplates"

/** One-tap WhatsApp: pick a message, WhatsApp opens with the text filled in, and the order is tagged as "sent". */
export default function WhatsAppTemplateMenu({
  order,
  orderId,
  sentTags = [],
  className,
}: {
  order: WaOrder
  orderId: string
  sentTags?: string[]
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState<string[]>(sentTags)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", h)
    return () => document.removeEventListener("mousedown", h)
  }, [])

  const send = (key: WaTemplateKey) => {
    const t = WA_TEMPLATES.find((x) => x.key === key)!
    window.open(waLink(order.shippingPhone, t.build(order)), "_blank", "noopener,noreferrer")
    setOpen(false)
    if (key !== "custom") {
      setSent((p) => [...p, waSentTag(key)])
      fetch("/api/admin/whatsapp/mark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, template: key }),
      }).catch(() => {})
    }
  }

  return (
    <div ref={ref} className={cn("relative inline-block", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
      >
        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp <ChevronDown className="h-3 w-3" />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-1 w-64 overflow-hidden rounded-xl border bg-white shadow-lg">
          {WA_TEMPLATES.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => send(t.key)}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-neutral-50"
            >
              <span>{t.label}</span>
              {sent.includes(waSentTag(t.key)) && <Check className="h-3.5 w-3.5 text-emerald-600" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
