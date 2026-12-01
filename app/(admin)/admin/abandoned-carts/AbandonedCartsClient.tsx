"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Mail, Pencil, Trash2, BellOff, Bell } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export type CartRow = {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  itemCount: number
  itemSummary: string
  subtotal: number
  emailsSent: number
  recovered: boolean
  createdAt: string
  /** null when the email does not match a registered customer */
  emailsEnabled: boolean | null
}

const ageLabel = (iso: string) => {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 48) return `${hrs}h`
  return `${Math.floor(hrs / 24)}d`
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AbandonedCartsClient({ carts }: { carts: CartRow[] }) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [editing, setEditing] = useState<CartRow | null>(null)
  const [form, setForm] = useState({ name: "", email: "", phone: "" })
  const [sendTarget, setSendTarget] = useState<CartRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CartRow | null>(null)

  const call = async (key: string, url: string, init: RequestInit, ok: string) => {
    setBusy(key)
    try {
      const res = await fetch(url, init)
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || "Request failed")
      toast.success(json.message || ok)
      router.refresh()
      return true
    } catch (err: any) {
      toast.error(err.message)
      return false
    } finally {
      setBusy(null)
    }
  }

  const openEdit = (c: CartRow) => {
    setEditing(c)
    setForm({ name: c.name || "", email: c.email || "", phone: c.phone || "" })
  }

  const saveEdit = async () => {
    if (!editing) return
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) return toast.error("Enter a valid email address")
    const ok = await call(
      `edit-${editing.id}`,
      `/api/admin/abandoned-carts/${editing.id}`,
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) },
      "Contact updated"
    )
    if (ok) setEditing(null)
  }

  const confirmSend = async () => {
    if (!sendTarget) return
    const t = sendTarget
    setSendTarget(null)
    await call(
      `send-${t.id}`,
      "/api/admin/abandoned-carts/send",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cartId: t.id }) },
      "Recovery email sent"
    )
  }

  const toggleEmails = (c: CartRow) =>
    call(
      `opt-${c.id}`,
      `/api/admin/abandoned-carts/${c.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ abandonedCartEmailsEnabled: !c.emailsEnabled }),
      },
      c.emailsEnabled ? "Recovery emails stopped for this customer" : "Recovery emails re-enabled"
    )

  const confirmDelete = async () => {
    if (!deleteTarget) return
    const t = deleteTarget
    setDeleteTarget(null)
    await call(`del-${t.id}`, `/api/admin/abandoned-carts/${t.id}`, { method: "DELETE" }, "Cart deleted")
  }

  const actions = (c: CartRow) => (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        className="gap-1"
        disabled={!c.email || c.recovered || busy === `send-${c.id}`}
        title={c.email ? "Send 5% recovery voucher email" : "Add an email first"}
        onClick={() => setSendTarget(c)}
      >
        <Mail className="h-3.5 w-3.5" /> {busy === `send-${c.id}` ? "Sending..." : "5% voucher"}
      </Button>
      <Button size="sm" variant="outline" className="gap-1" onClick={() => openEdit(c)}>
        <Pencil className="h-3.5 w-3.5" /> Edit
      </Button>
      {c.emailsEnabled !== null && (
        <Button size="sm" variant="outline" className="gap-1" disabled={busy === `opt-${c.id}`} onClick={() => toggleEmails(c)}>
          {c.emailsEnabled ? <BellOff className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
          {c.emailsEnabled ? "Stop emails" : "Resume emails"}
        </Button>
      )}
      <Button size="sm" variant="ghost" className="gap-1 text-red-600 hover:text-red-700" onClick={() => setDeleteTarget(c)}>
        <Trash2 className="h-3.5 w-3.5" /> Delete
      </Button>
    </div>
  )

  return (
    <>
      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {carts.length === 0 && (
          <p className="rounded-md border bg-white p-6 text-center text-sm text-muted-foreground">No abandoned carts yet</p>
        )}
        {carts.map((c) => (
          <div key={c.id} className="space-y-2 rounded-md border bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{c.name || c.email || c.phone || "Anonymous"}</p>
                {(c.name && (c.email || c.phone)) && <p className="truncate text-xs text-muted-foreground">{c.email || c.phone}</p>}
              </div>
              <Badge variant={c.recovered ? "default" : "secondary"}>{c.recovered ? "Recovered" : "Abandoned"}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {c.itemCount} item(s) · <span className="font-mono font-medium text-foreground">৳{c.subtotal.toLocaleString()}</span> · {ageLabel(c.createdAt)} ago · {c.emailsSent}/3 emails
            </p>
            {c.emailsEnabled === false && <p className="text-xs text-amber-700">Recovery emails stopped for this customer</p>}
            {actions(c)}
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-md border bg-white md:block">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Customer</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Items</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Value</th>
              <th className="hidden px-4 py-3 text-left font-medium text-muted-foreground lg:table-cell">Emails</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Age</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {carts.length === 0 && (
              <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">No abandoned carts yet</td></tr>
            )}
            {carts.map((c) => (
              <tr key={c.id} className="hover:bg-muted/10">
                <td className="max-w-[200px] px-4 py-3">
                  <div className="truncate">{c.name || c.email || c.phone || <span className="text-muted-foreground">Anonymous</span>}</div>
                  {c.name && (c.email || c.phone) && <div className="truncate text-xs text-muted-foreground">{c.email || c.phone}</div>}
                  {c.emailsEnabled === false && <div className="text-[11px] text-amber-700">emails stopped</div>}
                </td>
                <td className="max-w-[220px] px-4 py-3 text-muted-foreground">
                  <div className="truncate" title={c.itemSummary}>{c.itemSummary || `${c.itemCount} item(s)`}</div>
                </td>
                <td className="px-4 py-3 font-mono font-medium">৳{c.subtotal.toLocaleString()}</td>
                <td className="hidden px-4 py-3 lg:table-cell">{c.emailsSent}/3</td>
                <td className="px-4 py-3 text-muted-foreground" suppressHydrationWarning>{ageLabel(c.createdAt)}</td>
                <td className="px-4 py-3">
                  <Badge variant={c.recovered ? "default" : "secondary"}>{c.recovered ? "Recovered" : "Abandoned"}</Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end">{actions(c)}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit contact */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit contact</DialogTitle>
            <DialogDescription>Correct the contact details used for recovery emails.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full" />
            <Input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full" />
            <Input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full" />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={saveEdit} disabled={busy === `edit-${editing?.id}`}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm send */}
      <Dialog open={!!sendTarget} onOpenChange={(o) => !o && setSendTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send recovery email?</DialogTitle>
            <DialogDescription>
              This emails {sendTarget?.email} a reminder with the 5% COMEBACK5 voucher for their ৳{sendTarget?.subtotal.toLocaleString()} cart.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setSendTarget(null)}>Cancel</Button>
            <Button onClick={confirmSend} className="bg-[#FF6A00] text-white hover:bg-[#e55f00]">Send email</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm delete */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this cart?</DialogTitle>
            <DialogDescription>The abandoned cart record is removed permanently. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
