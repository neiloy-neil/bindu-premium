"use client"

import { useState } from "react"
import { formatDate, formatDateTime } from "@/lib/dhaka"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type Order = {
  id: string
  orderNumber: string
  status: string
  total: number
  createdAt: string
}

type Customer = {
  id: string
  name: string
  email: string
  phone: string
  role: string
  isLocked: boolean
  joinedDate: string
  totalOrders: number
  totalSpent: number
  orders: Order[]
  lastOrderAt?: string
  tags?: string[]
}

function segmentsOf(c: Customer): string[] {
  const out: string[] = []
  if (c.totalSpent >= 10000) out.push("VIP")
  if (c.totalOrders >= 3) out.push("Loyal")
  if (c.totalOrders === 0) out.push("Never ordered")
  return out
}

function SegmentBadges({ customer }: { customer: Customer }) {
  const segs = segmentsOf(customer)
  if (segs.length === 0) return null
  return (
    <>
      {segs.map((s) => (
        <Badge key={s} variant="outline" className={s === "VIP" ? "border-bindu-orange text-bindu-orange" : ""}>
          {s}
        </Badge>
      ))}
    </>
  )
}

export function CustomerClient({ data }: { data: Customer[] }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "")
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [customers, setCustomers] = useState<Customer[]>(data)
  const [lockLoading, setLockLoading] = useState<string | null>(null)
  const [form, setForm] = useState({ name: "", email: "", phone: "" })
  const [tagInput, setTagInput] = useState("")
  const [saving, setSaving] = useState(false)
  const [editMsg, setEditMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const toggleLock = async (customer: Customer) => {
    setLockLoading(customer.id)
    try {
      const res = await fetch("/api/admin/customers/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: customer.id, lock: !customer.isLocked }),
      })
      if (!res.ok) throw new Error("Failed")
      setCustomers(prev => prev.map(c => c.id === customer.id ? { ...c, isLocked: !c.isLocked } : c))
      if (selectedCustomer?.id === customer.id) setSelectedCustomer(c => c ? { ...c, isLocked: !c.isLocked } : null)
    } catch {
      alert("Failed to update lock status")
    } finally {
      setLockLoading(null)
    }
  }

  const editable = !!selectedCustomer && selectedCustomer.role !== "GUEST"

  const openCustomer = (c: Customer) => {
    setSelectedCustomer(c)
    setForm({
      name: c.name === "—" ? "" : c.name,
      email: c.email === "—" ? "" : c.email,
      phone: c.phone === "—" ? "" : c.phone,
    })
    setTagInput("")
    setEditMsg(null)
  }

  const patchCustomer = async (body: Record<string, unknown>) => {
    if (!selectedCustomer) return null
    const res = await fetch(`/api/admin/customers/${selectedCustomer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      throw new Error(j.error || "Request failed")
    }
    return res
  }

  const updateLocal = (id: string, patch: Partial<Customer>) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
    setSelectedCustomer((c) => (c && c.id === id ? { ...c, ...patch } : c))
  }

  const saveProfile = async () => {
    if (!selectedCustomer) return
    setSaving(true)
    setEditMsg(null)
    try {
      await patchCustomer({ name: form.name, email: form.email, phone: form.phone })
      updateLocal(selectedCustomer.id, {
        name: form.name || "—",
        email: form.email,
        phone: form.phone || "—",
      })
      setEditMsg({ ok: true, text: "Saved" })
    } catch (e) {
      setEditMsg({ ok: false, text: e instanceof Error ? e.message : "Failed to save" })
    } finally {
      setSaving(false)
    }
  }

  const addTag = async () => {
    const tag = tagInput.trim()
    if (!selectedCustomer || !tag) return
    try {
      await patchCustomer({ addTag: tag })
      const tags = Array.from(new Set([...(selectedCustomer.tags ?? []), tag]))
      updateLocal(selectedCustomer.id, { tags })
      setTagInput("")
    } catch (e) {
      setEditMsg({ ok: false, text: e instanceof Error ? e.message : "Failed to add tag" })
    }
  }

  const removeTag = async (tag: string) => {
    if (!selectedCustomer) return
    try {
      await patchCustomer({ removeTag: tag })
      updateLocal(selectedCustomer.id, { tags: (selectedCustomer.tags ?? []).filter((t) => t !== tag) })
    } catch (e) {
      setEditMsg({ ok: false, text: e instanceof Error ? e.message : "Failed to remove tag" })
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchTerm) {
      router.push(`/admin/customers?search=${encodeURIComponent(searchTerm)}`)
    } else {
      router.push(`/admin/customers`)
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex flex-wrap w-full sm:max-w-sm items-center gap-2">
        <Input
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <Button type="submit">Search</Button>
      </form>

      {/* Mobile: stacked cards */}
      <div className="md:hidden space-y-3">
        {customers.length === 0 ? (
          <div className="rounded-md border bg-white p-6 text-center text-sm text-neutral-500">No customers found.</div>
        ) : (
          customers.map((customer) => (
            <div
              key={customer.id}
              className={`rounded-lg border bg-white p-4 ${customer.isLocked ? "opacity-60" : ""}`}
              onClick={() => openCustomer(customer)}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium truncate">{customer.name}</p>
                  <p className="text-xs text-neutral-500 truncate">{customer.email}</p>
                  {customer.phone && <p className="text-xs text-neutral-500">{customer.phone}</p>}
                </div>
                <Badge variant={
                  customer.role === "ADMIN" ? "destructive" :
                  customer.role === "STAFF" ? "default" :
                  customer.role === "GUEST" ? "outline" :
                  "secondary"
                }>
                  {customer.role}
                </Badge>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                <SegmentBadges customer={customer} />
                {(customer.tags ?? []).map((t) => (
                  <Badge key={t} variant="secondary">{t}</Badge>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                <div className="text-xs text-neutral-500">
                  <p>{customer.totalOrders} order{customer.totalOrders === 1 ? "" : "s"} · Joined {formatDate(customer.joinedDate)}</p>
                  <p className="mt-0.5 text-sm font-medium text-neutral-900">৳{customer.totalSpent.toLocaleString()}</p>
                </div>
                <div onClick={e => e.stopPropagation()}>
                  <Button
                    size="sm"
                    className="h-9"
                    variant={customer.isLocked ? "outline" : "destructive"}
                    disabled={lockLoading === customer.id}
                    onClick={() => toggleLock(customer)}
                  >
                    {lockLoading === customer.id ? "..." : customer.isLocked ? "Unlock" : "Lock"}
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="hidden md:block rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined / First Order</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Total Spent</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center">
                  No customers found.
                </TableCell>
              </TableRow>
            ) : (
              customers.map((customer) => (
                <TableRow
                  key={customer.id}
                  className={`cursor-pointer hover:bg-neutral-100 ${customer.isLocked ? "opacity-60" : ""}`}
                  onClick={() => openCustomer(customer)}
                >
                  <TableCell className="font-medium">
                    {customer.name}
                    <div className="mt-1 flex flex-wrap gap-1">
                      <SegmentBadges customer={customer} />
                      {(customer.tags ?? []).map((t) => (
                        <Badge key={t} variant="secondary">{t}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>{customer.email}</TableCell>
                  <TableCell>{customer.phone}</TableCell>
                  <TableCell>
                    <Badge variant={
                      customer.role === "ADMIN" ? "destructive" :
                      customer.role === "STAFF" ? "default" :
                      customer.role === "GUEST" ? "outline" :
                      "secondary"
                    }>
                      {customer.role}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(customer.joinedDate)}</TableCell>
                  <TableCell className="text-right">{customer.totalOrders}</TableCell>
                  <TableCell className="text-right font-medium">
                    ৳{customer.totalSpent.toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <Button
                      size="sm"
                      variant={customer.isLocked ? "outline" : "destructive"}
                      disabled={lockLoading === customer.id}
                      onClick={() => toggleLock(customer)}
                    >
                      {lockLoading === customer.id ? "..." : customer.isLocked ? "Unlock" : "Lock"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selectedCustomer} onOpenChange={(open) => !open && setSelectedCustomer(null)}>
        <DialogContent className="max-w-[calc(100%-1rem)] sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selectedCustomer?.name}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto mt-4 space-y-5">
            {selectedCustomer && (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-md border p-2">
                    <p className="text-[11px] text-neutral-500">Lifetime value</p>
                    <p className="text-sm font-semibold">৳{selectedCustomer.totalSpent.toLocaleString()}</p>
                  </div>
                  <div className="rounded-md border p-2">
                    <p className="text-[11px] text-neutral-500">Orders</p>
                    <p className="text-sm font-semibold">{selectedCustomer.totalOrders}</p>
                  </div>
                  <div className="rounded-md border p-2">
                    <p className="text-[11px] text-neutral-500">Avg order</p>
                    <p className="text-sm font-semibold">
                      ৳{(selectedCustomer.totalOrders ? Math.round(selectedCustomer.totalSpent / selectedCustomer.totalOrders) : 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  <SegmentBadges customer={selectedCustomer} />
                </div>

                {editable ? (
                  <div className="space-y-3">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full" />
                      <Input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full" />
                      <Input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full" />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button size="sm" onClick={saveProfile} disabled={saving}>{saving ? "Saving..." : "Save details"}</Button>
                      {editMsg && <span className={`text-xs ${editMsg.ok ? "text-green-600" : "text-red-600"}`}>{editMsg.text}</span>}
                    </div>
                    <div>
                      <p className="mb-1 text-xs font-medium text-neutral-500">Tags</p>
                      <div className="flex flex-wrap items-center gap-1">
                        {(selectedCustomer.tags ?? []).map((t) => (
                          <Badge key={t} variant="secondary" className="gap-1">
                            {t}
                            <button type="button" aria-label={`Remove ${t}`} onClick={() => removeTag(t)} className="ml-1 hover:text-red-600">×</button>
                          </Badge>
                        ))}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Input
                          placeholder="Add tag"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag() } }}
                          className="w-full sm:w-48"
                        />
                        <Button size="sm" variant="outline" onClick={addTag}>Add</Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500">Guest customers have no account to edit.</p>
                )}
                <h3 className="text-sm font-semibold">Order history</h3>
              </>
            )}
            {selectedCustomer?.orders.length === 0 ? (
              <p className="text-sm text-neutral-500">No orders found for this customer.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedCustomer?.orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.orderNumber}</TableCell>
                      <TableCell>{formatDateTime(order.createdAt)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{order.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">৳{order.total.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
