"use client"

import { useMemo, useState } from "react"
import { dhakaDate } from "@/lib/dhaka"
import { Download, Mail, Search, UserCheck, UserX, Users, TrendingDown } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export type SubscriberRow = {
  id: string
  email: string
  name: string | null
  provider: string
  status: string
  createdAt: string
}

type Filter = "ALL" | "SUBSCRIBED" | "UNSUBSCRIBED"

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

const csvCell = (v: string) => `"${v.replace(/"/g, '""')}"`

export default function SubscribersClient({ data, total, limit }: { data: SubscriberRow[]; total: number; limit: number }) {
  const [subscribers, setSubscribers] = useState(data)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<Filter>("ALL")
  const [target, setTarget] = useState<SubscriberRow | null>(null)
  const [busy, setBusy] = useState(false)

  const stats = useMemo(() => {
    const active = subscribers.filter((s) => s.status === "subscribed").length
    const unsub = subscribers.filter((s) => s.status === "unsubscribed").length
    return {
      all: subscribers.length,
      active,
      unsub,
      retention: subscribers.length ? Math.round((active / subscribers.length) * 100) : 0,
    }
  }, [subscribers])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return subscribers.filter((s) => {
      if (filter === "SUBSCRIBED" && s.status !== "subscribed") return false
      if (filter === "UNSUBSCRIBED" && s.status !== "unsubscribed") return false
      if (!q) return true
      return s.email.toLowerCase().includes(q) || (s.name || "").toLowerCase().includes(q)
    })
  }, [subscribers, filter, search])

  async function confirmUnsubscribe() {
    if (!target) return
    setBusy(true)
    try {
      const res = await fetch("/api/admin/subscribers/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target.email }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Request failed")
      setSubscribers((prev) => prev.map((s) => (s.id === target.id ? { ...s, status: "unsubscribed" } : s)))
      toast.success(`${target.email} was unsubscribed.`)
      setTarget(null)
    } catch (err: any) {
      toast.error(err.message || "Could not unsubscribe this contact")
    } finally {
      setBusy(false)
    }
  }

  function exportCsv() {
    const rows = [["Email", "Name", "Provider", "Status", "Subscribed"]]
    filtered.forEach((s) => rows.push([s.email, s.name || "", s.provider, s.status, s.createdAt.slice(0, 10)]))
    const csv = rows.map((r) => r.map(csvCell).join(",")).join("\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }))
    a.download = `subscribers_${dhakaDate()}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(a.href)
  }

  const kpis = [
    { label: "Total contacts", value: stats.all, hint: total > limit ? `Showing newest ${limit} of ${total}` : "In your list", icon: Users },
    { label: "Subscribed", value: stats.active, hint: "Receiving marketing emails", icon: UserCheck },
    { label: "Unsubscribed", value: stats.unsub, hint: "Opted out", icon: TrendingDown },
    { label: "Retention", value: `${stats.retention}%`, hint: "Subscribed share of list", icon: Mail },
  ]

  const tabs: { value: Filter; label: string; count: number }[] = [
    { value: "ALL", label: "All", count: stats.all },
    { value: "SUBSCRIBED", label: "Subscribed", count: stats.active },
    { value: "UNSUBSCRIBED", label: "Unsubscribed", count: stats.unsub },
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
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="flex flex-col gap-3 p-4 border-b md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search email or name…"
                aria-label="Search subscribers"
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {tabs.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setFilter(t.value)}
                  aria-pressed={filter === t.value}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    filter === t.value ? "bg-bindu-navy text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {t.label} <span className="opacity-70">({t.count})</span>
                </button>
              ))}
              <Button variant="outline" size="sm" onClick={exportCsv} disabled={filtered.length === 0} className="gap-2">
                <Download className="h-4 w-4" /> Export CSV
              </Button>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Provider</TableHead>
                <TableHead>Subscribed</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                    No subscribers match your search.
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.email}</TableCell>
                  <TableCell>{s.name || <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell className="capitalize">{s.provider}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(s.createdAt)}</TableCell>
                  <TableCell>
                    <Badge variant={s.status === "subscribed" ? "default" : "secondary"} className="capitalize">
                      {s.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {s.status !== "unsubscribed" && (
                      <Button variant="ghost" size="icon" onClick={() => setTarget(s)} title="Unsubscribe" aria-label={`Unsubscribe ${s.email}`}>
                        <UserX className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="p-4 border-t text-xs text-muted-foreground">
            Showing {filtered.length} of {subscribers.length} loaded contacts.
          </p>
        </CardContent>
      </Card>

      <Dialog open={!!target} onOpenChange={(v) => { if (!busy && !v) setTarget(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unsubscribe this contact?</DialogTitle>
            <DialogDescription>
              {target?.email} will stop receiving marketing emails. They are marked as unsubscribed here and in your email provider.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={busy}>Cancel</Button>
            <Button variant="destructive" onClick={confirmUnsubscribe} disabled={busy}>
              {busy ? "Unsubscribing…" : "Unsubscribe"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
