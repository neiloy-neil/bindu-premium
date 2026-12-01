"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { Mail, MailOpen, Check, Search, Trash2, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type Message = {
  id: string
  name: string
  email: string
  subject: string | null
  message: string
  isRead: boolean
  isReplied: boolean
  createdAt: string | Date
}

type Filter = "all" | "unread" | "replied"

export default function ContactInbox({ initialMessages }: { initialMessages: Message[] }) {
  const [messages, setMessages] = useState(initialMessages)
  const [selected, setSelected] = useState<Message | null>(null)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<Filter>("all")
  const [replyText, setReplyText] = useState("")
  const [confirmReply, setConfirmReply] = useState(false)
  const [sending, setSending] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const unread = messages.filter((m) => !m.isRead).length

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return messages.filter((m) => {
      if (filter === "unread" && m.isRead) return false
      if (filter === "replied" && !m.isReplied) return false
      if (!q) return true
      return [m.name, m.email, m.subject || "", m.message].some((f) => f.toLowerCase().includes(q))
    })
  }, [messages, query, filter])

  const patchLocal = (id: string, patch: Partial<Message>) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
    setSelected((s) => (s?.id === id ? { ...s, ...patch } : s))
  }

  async function act(id: string, action: "markRead" | "markUnread" | "markReplied") {
    const res = await fetch(`/api/admin/contact/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    })
    if (!res.ok) {
      toast.error("Could not update message")
      return false
    }
    if (action === "markRead") patchLocal(id, { isRead: true })
    if (action === "markUnread") patchLocal(id, { isRead: false })
    if (action === "markReplied") patchLocal(id, { isReplied: true, isRead: true })
    return true
  }

  function openMessage(msg: Message) {
    setSelected(msg)
    setReplyText("")
    setConfirmReply(false)
    if (!msg.isRead) act(msg.id, "markRead")
  }

  async function sendReply() {
    if (!selected) return
    setSending(true)
    try {
      const res = await fetch("/api/admin/contact/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id, replyText: replyText.trim() }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || "Failed to send reply")
      patchLocal(selected.id, { isReplied: true, isRead: true })
      toast.success(`Reply sent to ${selected.email}`)
      setReplyText("")
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSending(false)
      setConfirmReply(false)
    }
  }

  async function deleteMessage() {
    if (!selected) return
    const id = selected.id
    setDeleteOpen(false)
    const res = await fetch(`/api/admin/contact/${id}`, { method: "DELETE" })
    if (!res.ok) return toast.error("Failed to delete message")
    setMessages((prev) => prev.filter((m) => m.id !== id))
    setSelected(null)
    toast.success("Message deleted")
  }

  const tabs: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "unread", label: "Unread" },
    { key: "replied", label: "Replied" },
  ]

  return (
    <div className="bg-white border rounded-lg overflow-hidden flex flex-col md:flex-row" style={{ minHeight: 420 }}>
      {/* List */}
      <div className={`w-full md:w-80 md:border-r flex-col shrink-0 ${selected ? "hidden md:flex" : "flex"}`}>
        <div className="px-4 py-3 border-b bg-slate-50 space-y-2">
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Messages</span>
            {unread > 0 && (
              <span className="bg-[#FF6A00] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{unread} new</span>
            )}
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" placeholder="Search messages..." value={query} onChange={(e) => setQuery(e.target.value)} className="w-full pl-8" />
          </div>
          <div className="flex gap-1">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setFilter(t.key)}
                className={`flex-1 rounded px-2 py-1 text-xs font-medium ${filter === t.key ? "bg-[#071B3B] text-white" : "bg-white border text-muted-foreground"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        {visible.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-6 text-sm text-muted-foreground">No messages found</div>
        ) : (
          <ul className="flex-1 overflow-y-auto divide-y">
            {visible.map((msg) => (
              <li
                key={msg.id}
                onClick={() => openMessage(msg)}
                className={`px-4 py-3 cursor-pointer hover:bg-slate-50 transition-colors ${selected?.id === msg.id ? "bg-orange-50 border-l-2 border-[#FF6A00]" : ""}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {!msg.isRead ? <Mail className="w-3.5 h-3.5 text-[#FF6A00] shrink-0" /> : <MailOpen className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                    <span className={`text-sm truncate ${!msg.isRead ? "font-semibold" : "text-muted-foreground"}`}>{msg.name}</span>
                  </div>
                  {msg.isReplied && <Check className="w-3.5 h-3.5 text-green-500 shrink-0" />}
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{msg.subject || msg.message.substring(0, 50)}</p>
                <p className="text-[10px] text-muted-foreground mt-1" suppressHydrationWarning>{new Date(msg.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Detail pane */}
      {selected ? (
        <div className="flex-1 min-w-0 p-4 sm:p-6 overflow-y-auto">
          <button type="button" onClick={() => setSelected(null)} className="md:hidden mb-4 inline-flex items-center gap-1 text-sm font-medium text-[#071B3B]">
            ← Back to messages
          </button>
          <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold break-words">{selected.subject || "(No subject)"}</h2>
              <p className="text-sm text-muted-foreground mt-0.5 break-words">
                From <a href={`mailto:${selected.email}`} className="text-blue-600 hover:underline">{selected.name} &lt;{selected.email}&gt;</a>
                {" · "}
                <span suppressHydrationWarning>{new Date(selected.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <Button variant="outline" size="sm" onClick={() => act(selected.id, selected.isRead ? "markUnread" : "markRead")}>
                {selected.isRead ? "Mark unread" : "Mark read"}
              </Button>
              {!selected.isReplied ? (
                <Button variant="outline" size="sm" onClick={() => act(selected.id, "markReplied").then((ok) => ok && toast.success("Marked as replied"))}>
                  Mark replied
                </Button>
              ) : (
                <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                  <Check className="w-3.5 h-3.5" /> Replied
                </span>
              )}
              <Button variant="ghost" size="sm" className="gap-1 text-red-600 hover:text-red-700" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </div>
          </div>

          <div className="bg-slate-50 rounded-lg p-4 sm:p-5 text-sm leading-relaxed whitespace-pre-wrap break-words">{selected.message}</div>

          <div className="mt-6 space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Reply to {selected.name}</label>
            <textarea
              rows={5}
              value={replyText}
              onChange={(e) => { setReplyText(e.target.value); setConfirmReply(false) }}
              placeholder="Write your reply. It is emailed to the customer from Bindu Premium."
              className="w-full rounded-md border bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-[#FF6A00]/30"
            />
            {confirmReply && (
              <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-900">This sends a real email to {selected.email}. Confirm to send.</p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {!confirmReply ? (
                <Button size="sm" disabled={!replyText.trim()} onClick={() => setConfirmReply(true)} className="gap-1 bg-[#FF6A00] text-white hover:bg-[#e55f00]">
                  <Send className="h-3.5 w-3.5" /> Send reply
                </Button>
              ) : (
                <>
                  <Button size="sm" variant="outline" onClick={() => setConfirmReply(false)}>Cancel</Button>
                  <Button size="sm" disabled={sending} onClick={sendReply} className="bg-[#071B3B] text-white hover:bg-[#0a2858]">
                    {sending ? "Sending..." : "Confirm & send"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center text-sm text-muted-foreground">Select a message to read it</div>
      )}

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this message?</DialogTitle>
            <DialogDescription>The message from {selected?.name} is removed permanently. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={deleteMessage}>Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
