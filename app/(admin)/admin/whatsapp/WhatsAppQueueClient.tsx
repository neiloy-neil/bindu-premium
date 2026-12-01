"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { MessageCircle, Check, SkipForward } from "lucide-react"
import { cn } from "@/lib/utils"
import { WA_TEMPLATES, waLink, waSentTag, type WaOrder, type WaTemplateKey } from "@/lib/whatsappTemplates"

type Row = WaOrder & { id: string; tags: string[]; createdAt: string }

const QUEUE_KEYS: WaTemplateKey[] = ["confirm", "cod_call", "shipped", "delivered_review", "partial_followup"]

export default function WhatsAppQueueClient({ orders }: { orders: Row[] }) {
  const [tab, setTab] = useState<WaTemplateKey>("confirm")
  const [sentLocal, setSentLocal] = useState<Record<string, boolean>>({})
  const [skipped, setSkipped] = useState<Record<string, boolean>>({})

  const template = WA_TEMPLATES.find((t) => t.key === tab)!
  const tag = waSentTag(tab)
  const isSent = (o: Row) => o.tags.includes(tag) || sentLocal[`${o.id}:${tab}`]

  const counts = useMemo(
    () =>
      Object.fromEntries(
        QUEUE_KEYS.map((k) => {
          const t = WA_TEMPLATES.find((x) => x.key === k)!
          return [k, orders.filter((o) => t.queue(o) && !o.tags.includes(waSentTag(k))).length]
        })
      ),
    [orders]
  )

  const matching = orders.filter((o) => template.queue(o))
  const todo = matching.filter((o) => !isSent(o) && !skipped[`${o.id}:${tab}`])
  const done = matching.filter((o) => isSent(o))

  const send = (o: Row) => {
    window.open(waLink(o.shippingPhone, template.build(o)), "_blank", "noopener,noreferrer")
    setSentLocal((p) => ({ ...p, [`${o.id}:${tab}`]: true }))
    fetch("/api/admin/whatsapp/mark", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: o.id, template: tab }),
    }).catch(() => {})
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {QUEUE_KEYS.map((k) => {
          const t = WA_TEMPLATES.find((x) => x.key === k)!
          return (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold",
                tab === k ? "border-bindu-navy bg-bindu-navy text-white" : "bg-white text-bindu-navy hover:bg-bindu-light-grey"
              )}
            >
              {t.label} <span className={cn("ml-1 rounded-full px-1.5", tab === k ? "bg-white/20" : "bg-bindu-light-grey")}>{counts[k]}</span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-white p-3">
        <p className="text-sm">
          <strong>{todo.length}</strong> to message · <span className="text-muted-foreground">{done.length} already sent (last 30 days)</span>
        </p>
        <button
          type="button"
          disabled={todo.length === 0}
          onClick={() => send(todo[0])}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
        >
          <MessageCircle className="h-4 w-4" /> Send next{todo[0] ? ` · #${todo[0].orderNumber}` : ""}
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-white">
        {todo.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Nobody to message for this list. 🎉</p>}
        <div className="divide-y">
          {todo.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <Link href={`/admin/orders/${o.id}`} className="font-semibold text-sm hover:underline">
                  #{o.orderNumber}
                </Link>
                <p className="truncate text-xs text-muted-foreground">
                  {o.shippingName} · {o.shippingPhone} · ৳{Math.round(Number(o.total)).toLocaleString()}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSkipped((p) => ({ ...p, [`${o.id}:${tab}`]: true }))}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-bindu-light-grey"
                >
                  <SkipForward className="h-3.5 w-3.5" /> Skip
                </button>
                <button
                  type="button"
                  onClick={() => send(o)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {done.length > 0 && (
        <details className="rounded-2xl border bg-white p-3 text-sm">
          <summary className="cursor-pointer font-medium">Already sent ({done.length})</summary>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {done.map((o) => (
              <li key={o.id} className="flex items-center gap-1.5">
                <Check className="h-3 w-3 text-emerald-600" /> #{o.orderNumber} · {o.shippingName}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}
