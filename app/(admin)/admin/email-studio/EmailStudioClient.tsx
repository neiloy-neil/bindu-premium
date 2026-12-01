"use client"

import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, CheckCircle2, Loader2, Mail, Monitor, Send, ShieldCheck, Smartphone, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type Category = "ORDERS" | "MARKETING" | "ADMIN"

type Template = {
  key: string
  label: string
  category: Category
  description: string
  data: string[]
}

const TEMPLATES: Template[] = [
  { key: "order_confirmation", label: "Order confirmation", category: "ORDERS", description: "Sent when a customer places an order.", data: ["Customer name", "Order number", "Items", "Totals", "Shipping address"] },
  { key: "shipping_dispatched", label: "Shipping dispatched", category: "ORDERS", description: "Sent when an order is handed to the courier.", data: ["Customer name", "Order number", "Courier", "Tracking code"] },
  { key: "order_status_update", label: "Order status update", category: "ORDERS", description: "Sent when an order moves to a new status.", data: ["Customer name", "Order number", "Status", "Note"] },
  { key: "order_delivered", label: "Order delivered", category: "ORDERS", description: "Sent after successful delivery.", data: ["Customer name", "Order number", "Delivery date"] },
  { key: "return_update", label: "Return update", category: "ORDERS", description: "Sent when a return is approved, received or refunded.", data: ["Customer name", "Order number", "Return status", "Refund amount", "Admin note"] },
  { key: "abandoned_cart", label: "Abandoned cart", category: "MARKETING", description: "Reminder sent to customers who left items in their cart.", data: ["Customer name", "Cart items", "Checkout link"] },
  { key: "review_request", label: "Review request", category: "MARKETING", description: "Asks the customer to review products after delivery.", data: ["Customer name", "Purchased products", "Review link"] },
  { key: "welcome_email", label: "Customer welcome", category: "MARKETING", description: "Sent when a new customer creates an account.", data: ["Customer name", "Store link"] },
  { key: "newsletter_welcome", label: "Newsletter sign-up", category: "MARKETING", description: "Sent right after someone subscribes in the footer.", data: ["Store link"] },
  { key: "gift_card", label: "Gift card", category: "MARKETING", description: "Sent to the recipient with their gift card code.", data: ["Recipient", "Sender", "Code", "Balance", "Message"] },
  { key: "store_credit", label: "Store credit issued", category: "MARKETING", description: "Sent when store credit is added to an account.", data: ["Customer name", "Amount", "Reason", "Balance"] },
  { key: "back_in_stock", label: "Back in stock", category: "MARKETING", description: "Sent to customers waiting for a product to return.", data: ["Product", "Variant", "Product link"] },
  { key: "admin_new_order", label: "Admin: new order", category: "ADMIN", description: "Internal alert for your team when an order arrives.", data: ["Order number", "Customer", "Total", "Payment method"] },
  { key: "admin_low_stock", label: "Admin: low stock", category: "ADMIN", description: "Internal alert when a variant runs low.", data: ["Product", "Size", "Remaining stock"] },
]

const CATEGORY_LABEL: Record<Category | "ALL", string> = { ALL: "All", ORDERS: "Orders", MARKETING: "Marketing", ADMIN: "Admin" }

const CATEGORY_STYLE: Record<Category, string> = {
  ORDERS: "bg-bindu-navy/10 text-bindu-navy border-bindu-navy/20",
  MARKETING: "bg-bindu-orange/10 text-bindu-orange border-bindu-orange/30",
  ADMIN: "bg-muted text-muted-foreground border-border",
}

export default function EmailStudioClient({ providers }: { providers: string[] }) {
  const [selected, setSelected] = useState(TEMPLATES[0].key)
  const [category, setCategory] = useState<Category | "ALL">("ALL")
  const [html, setHtml] = useState("")
  const [subject, setSubject] = useState("")
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop")
  const [testEmail, setTestEmail] = useState("")
  const [sending, setSending] = useState(false)

  const active = TEMPLATES.find((t) => t.key === selected) || TEMPLATES[0]
  const visible = useMemo(() => (category === "ALL" ? TEMPLATES : TEMPLATES.filter((t) => t.category === category)), [category])
  const configured = providers.length > 0

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError(null)
    fetch(`/api/admin/email-templates/preview?template=${selected}`, { signal: controller.signal })
      .then(async (r) => {
        const d = await r.json()
        if (!r.ok) throw new Error(d.error || "Could not render this template")
        setHtml(d.html)
        setSubject(d.subject)
      })
      .catch((e) => {
        if (e.name !== "AbortError") setLoadError(e.message || "Could not render this template")
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [selected])

  async function sendTest() {
    if (!/^\S+@\S+\.\S+$/.test(testEmail)) {
      toast.error("Enter a valid email address.")
      return
    }
    setSending(true)
    try {
      const res = await fetch("/api/admin/email-templates/test-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: selected, to: testEmail }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to send the test email")
      toast.success(`Test email sent to ${testEmail}.`)
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSending(false)
    }
  }

  const kpis = [
    { label: "Templates", value: TEMPLATES.length, hint: "Customer and admin emails", icon: Mail },
    { label: "Order emails", value: TEMPLATES.filter((t) => t.category === "ORDERS").length, hint: "Order and return lifecycle", icon: CheckCircle2 },
    { label: "Marketing emails", value: TEMPLATES.filter((t) => t.category === "MARKETING").length, hint: "Carts, reviews and offers", icon: Sparkles },
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardContent className="p-4 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{k.label}</p>
                <p className="text-2xl font-bold text-bindu-navy mt-1">{k.value}</p>
                <p className="text-xs text-muted-foreground mt-1 truncate">{k.hint}</p>
              </div>
              <k.icon className="h-5 w-5 text-bindu-orange shrink-0" aria-hidden="true" />
            </CardContent>
          </Card>
        ))}
        <Card className={configured ? undefined : "border-bindu-orange/50"}>
          <CardContent className="p-4 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Email provider</p>
              <p className={cn("text-2xl font-bold mt-1", configured ? "text-bindu-success" : "text-bindu-orange")}>{configured ? "Configured" : "Not set up"}</p>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {configured ? providers.join(", ") : "Test sends will fail until one is added"}
              </p>
            </div>
            {configured ? (
              <ShieldCheck className="h-5 w-5 text-bindu-success shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-bindu-orange shrink-0" aria-hidden="true" />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-4 overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center gap-1 p-3 border-b overflow-x-auto" role="group" aria-label="Filter templates">
              {(["ALL", "ORDERS", "MARKETING", "ADMIN"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  aria-pressed={category === c}
                  className={cn(
                    "rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap transition-colors",
                    category === c ? "bg-bindu-navy text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {CATEGORY_LABEL[c]}
                </button>
              ))}
            </div>
            <ul className="divide-y max-h-[640px] overflow-y-auto">
              {visible.map((t) => (
                <li key={t.key}>
                  <button
                    onClick={() => setSelected(t.key)}
                    aria-current={selected === t.key}
                    className={cn(
                      "w-full text-left p-3.5 transition-colors border-l-4",
                      selected === t.key ? "bg-muted/60 border-bindu-orange" : "border-transparent hover:bg-muted/40"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-bindu-navy truncate">{t.label}</span>
                      <Badge variant="outline" className={cn("text-[10px] uppercase", CATEGORY_STYLE[t.category])}>{CATEGORY_LABEL[t.category]}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{t.description}</p>
                  </button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="lg:col-span-8 space-y-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Subject line</p>
                  <p className="text-sm font-semibold text-bindu-navy truncate">{loading ? "Loading…" : subject || "—"}</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex rounded-lg border p-0.5" role="group" aria-label="Preview size">
                    <button
                      onClick={() => setViewport("desktop")}
                      aria-pressed={viewport === "desktop"}
                      title="Desktop (620px)"
                      className={cn("p-1.5 rounded-md transition-colors", viewport === "desktop" ? "bg-bindu-navy text-white" : "text-muted-foreground hover:text-foreground")}
                    >
                      <Monitor className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setViewport("mobile")}
                      aria-pressed={viewport === "mobile"}
                      title="Mobile (375px)"
                      className={cn("p-1.5 rounded-md transition-colors", viewport === "mobile" ? "bg-bindu-navy text-white" : "text-muted-foreground hover:text-foreground")}
                    >
                      <Smartphone className="h-4 w-4" />
                    </button>
                  </div>
                  <Input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="Send a test to…"
                    aria-label="Test recipient email"
                    className="w-48"
                  />
                  <Button onClick={sendTest} disabled={sending || !configured} className="gap-2" title={configured ? undefined : "No email provider is configured"}>
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Send test
                  </Button>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide mb-2">Information in this email</p>
                <div className="flex flex-wrap gap-1.5">
                  {active.data.map((d) => (
                    <Badge key={d} variant="secondary">{d}</Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  The preview uses sample data. Wording and layout of these emails are set in code, so changes to them go through a developer.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="rounded-xl border bg-muted/50 p-4 md:p-6 flex items-center justify-center min-h-[600px] overflow-x-auto">
            {loading ? (
              <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground" role="status">
                <Loader2 className="h-6 w-6 animate-spin text-bindu-orange" />
                Rendering preview…
              </div>
            ) : loadError ? (
              <div className="flex flex-col items-center gap-2 text-sm text-destructive text-center" role="alert">
                <AlertTriangle className="h-6 w-6" />
                {loadError}
              </div>
            ) : (
              <iframe
                key={selected + viewport}
                srcDoc={html}
                sandbox=""
                title={`${active.label} preview`}
                className="bg-white rounded-lg shadow-lg border max-w-full"
                style={{ width: viewport === "desktop" ? 620 : 375, height: 640 }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
