"use client"

import { useState } from "react"
import { Button } from "@/components/premium/Button"

const TOPICS: Record<string, string> = {
  order_status: "Order Status",
  returns: "Returns & Exchanges",
  sizing: "Sizing Advice",
  wholesale: "Wholesale Inquiry",
  other: "Other",
}

const fieldClass =
  "w-full bg-bindu-light-grey border border-bindu-border-grey px-4 focus:border-bindu-navy focus:ring-0 outline-none transition-colors"

type Status = "idle" | "loading" | "success" | "error"

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", orderNumber: "", subject: "", message: "" })
  const [status, setStatus] = useState<Status>("idle")
  const [error, setError] = useState("")

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (status === "loading") return
    setStatus("loading")
    setError("")
    try {
      const order = form.orderNumber.trim()
      const res = await fetch("/api/store/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          subject: TOPICS[form.subject] || form.subject,
          message: order ? `Order number: ${order}\n\n${form.message}` : form.message,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.")
      setStatus("success")
      setForm({ name: "", email: "", orderNumber: "", subject: "", message: "" })
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.")
      setStatus("error")
    }
  }

  if (status === "success") {
    return (
      <div className="text-center py-16" role="status">
        <div className="w-16 h-16 bg-bindu-light-grey text-bindu-orange rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-xl font-heading font-bold text-bindu-navy uppercase tracking-tight mb-4">Message Sent</h3>
        <p className="text-bindu-text-muted">
          Thank you for reaching out. We have emailed you a confirmation, and our support team will get back to you shortly.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-8 text-xs font-bold uppercase tracking-widest text-bindu-navy hover:text-bindu-orange transition-colors"
        >
          Send another message
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="contact-name" className="block text-xs font-bold uppercase tracking-widest text-bindu-navy">
          Full Name *
        </label>
        <input id="contact-name" type="text" required maxLength={120} autoComplete="name" value={form.name} onChange={set("name")} className={`${fieldClass} h-12`} />
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-email" className="block text-xs font-bold uppercase tracking-widest text-bindu-navy">
          Email Address *
        </label>
        <input id="contact-email" type="email" required maxLength={160} autoComplete="email" value={form.email} onChange={set("email")} className={`${fieldClass} h-12`} />
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-order" className="block text-xs font-bold uppercase tracking-widest text-bindu-navy">
          Order Number (Optional)
        </label>
        <input id="contact-order" type="text" maxLength={40} value={form.orderNumber} onChange={set("orderNumber")} className={`${fieldClass} h-12`} />
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-subject" className="block text-xs font-bold uppercase tracking-widest text-bindu-navy">
          Subject *
        </label>
        <select id="contact-subject" required value={form.subject} onChange={set("subject")} className={`${fieldClass} h-12 text-bindu-navy`}>
          <option value="">Select a topic</option>
          {Object.entries(TOPICS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="contact-message" className="block text-xs font-bold uppercase tracking-widest text-bindu-navy">
          Message *
        </label>
        <textarea
          id="contact-message"
          required
          rows={6}
          maxLength={4000}
          value={form.message}
          onChange={set("message")}
          className={`${fieldClass} p-4 resize-none`}
        />
      </div>

      {status === "error" && (
        <p role="alert" className="text-sm text-bindu-red">
          {error}
        </p>
      )}

      <Button
        type="submit"
        disabled={status === "loading"}
        className="w-full bg-bindu-navy hover:bg-bindu-orange text-white h-14 text-sm uppercase tracking-widest font-bold transition-colors disabled:opacity-60"
      >
        {status === "loading" ? "Sending…" : "Send Message"}
      </Button>
    </form>
  )
}
