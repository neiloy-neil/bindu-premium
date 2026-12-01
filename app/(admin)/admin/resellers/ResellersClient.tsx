"use client"

import { Fragment, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { ChevronDown, ChevronRight, Pencil, Search, Truck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export type ResellerRow = {
  id: string
  name: string
  email: string
  phone: string | null
  shopName: string | null
  facebookPage: string | null
  partnerType: string
  status: string
  resellerDiscountPct: number
  walletBalance: number
  totalEarned: number
  totalPaid: number
  isActive: boolean
  payoutMethod: string | null
  payoutNumber: string | null
  createdAt: string
  orderCount: number
  payoutCount: number
  recentOrders: {
    id: string
    orderNumber: string
    status: string
    total: number
    profit: number
    advancePaid: boolean
    createdAt: string
  }[]
}

const STATUS_OPTIONS = ["APPROVED", "PENDING", "SUSPENDED", "REJECTED"]

const statusStyle: Record<string, string> = {
  APPROVED: "bg-bindu-success/10 text-bindu-success border-bindu-success/30",
  PENDING: "bg-bindu-orange/10 text-bindu-orange border-bindu-orange/40",
  SUSPENDED: "bg-bindu-error/10 text-bindu-error border-bindu-error/30",
  REJECTED: "bg-bindu-error/10 text-bindu-error border-bindu-error/30",
}

const money = (n: number) => `৳${n.toLocaleString()}`

export default function ResellersClient({ data, currentSearch }: { data: ResellerRow[]; currentSearch: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [search, setSearch] = useState(currentSearch)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [target, setTarget] = useState<ResellerRow | null>(null)
  const [shopName, setShopName] = useState("")
  const [discountPct, setDiscountPct] = useState("15")
  const [status, setStatus] = useState("APPROVED")
  const [saving, setSaving] = useState(false)

  function submitSearch(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams(searchParams.toString())
    if (search.trim()) params.set("search", search.trim())
    else params.delete("search")
    params.delete("page")
    router.push(`/admin/resellers${params.toString() ? `?${params.toString()}` : ""}`, { scroll: false })
  }

  function openEdit(r: ResellerRow) {
    setTarget(r)
    setShopName(r.shopName || "")
    setDiscountPct(String(r.resellerDiscountPct))
    setStatus(r.status)
  }

  async function patch(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/admin/affiliates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      throw new Error(json.error || "Update failed")
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!target) return
    const pct = Number(discountPct)
    if (!Number.isFinite(pct) || pct < 0 || pct > 80) {
      toast.error("Wholesale discount must be between 0 and 80%.")
      return
    }
    setSaving(true)
    try {
      await patch(target.id, { shopName: shopName.trim(), resellerDiscountPct: pct, status })
      toast.success("Reseller updated")
      setTarget(null)
      router.refresh()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(id: string, next: boolean) {
    try {
      await patch(id, { isActive: next })
      toast.success(next ? "Reseller activated" : "Reseller deactivated")
      router.refresh()
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  return (
    <>
      <form onSubmit={submitSearch} className="relative p-4 border-b">
        <Search className="w-4 h-4 absolute left-7 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          placeholder="Search shop, owner, phone or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 max-w-md"
          aria-label="Search resellers"
        />
      </form>

      <Table className="max-md:[&_:is(th,td):nth-child(4)]:hidden max-md:[&_:is(th,td):nth-child(5)]:hidden max-md:[&_:is(th,td):nth-child(7)]:hidden">
        <TableHeader>
          <TableRow>
            <TableHead className="w-8" />
            <TableHead>Reseller</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Wholesale tier</TableHead>
            <TableHead>Orders</TableHead>
            <TableHead>Wallet</TableHead>
            <TableHead>Earned / Paid</TableHead>
            <TableHead>Active</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length === 0 && (
            <TableRow>
              <TableCell colSpan={9} className="py-10 text-center text-muted-foreground">
                No resellers found.
              </TableCell>
            </TableRow>
          )}
          {data.map((r) => {
            const open = expanded === r.id
            return (
              <Fragment key={r.id}>
                <TableRow>
                  <TableCell>
                    <button
                      onClick={() => setExpanded(open ? null : r.id)}
                      aria-expanded={open}
                      aria-label={open ? "Hide details" : "Show recent orders"}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </button>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium block">{r.shopName || r.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {r.name} · {r.email}
                    </span>
                    {r.phone && <span className="text-xs text-muted-foreground font-mono block">{r.phone}</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusStyle[r.status] || ""}>
                      {r.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{r.resellerDiscountPct}% off retail</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <Truck className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                      {r.orderCount}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono font-bold">{money(r.walletBalance)}</TableCell>
                  <TableCell className="font-mono text-xs">
                    <span className="text-bindu-navy font-bold">{money(r.totalEarned)}</span> / {money(r.totalPaid)}
                  </TableCell>
                  <TableCell>
                    <Switch checked={r.isActive} onCheckedChange={(v) => toggleActive(r.id, v)} aria-label={`Toggle ${r.shopName || r.name}`} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(r)} title="Edit reseller" aria-label="Edit reseller">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>

                {open && (
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableCell />
                    <TableCell colSpan={8}>
                      <div className="grid gap-6 md:grid-cols-[1fr_auto] py-2">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">Recent dropship orders</p>
                          {r.recentOrders.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No dropship orders yet.</p>
                          ) : (
                            <ul className="divide-y rounded-md border bg-background text-sm">
                              {r.recentOrders.map((o) => (
                                <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
                                  <Link href={`/admin/orders/${o.id}`} className="font-mono font-medium text-bindu-navy hover:text-bindu-orange">
                                    #{o.orderNumber}
                                  </Link>
                                  <Badge variant="secondary">{o.status}</Badge>
                                  <span className="font-mono">{money(o.total)}</span>
                                  <span className="font-mono text-xs text-muted-foreground">profit {money(o.profit)}</span>
                                  <span className={`text-xs ${o.advancePaid ? "text-bindu-success" : "text-muted-foreground"}`}>
                                    {o.advancePaid ? "advance paid" : "advance unpaid"}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                        <dl className="text-sm space-y-1.5 min-w-56">
                          <div className="flex flex-wrap justify-between gap-4">
                            <dt className="text-muted-foreground">Payout method</dt>
                            <dd>{r.payoutMethod || "—"}</dd>
                          </div>
                          <div className="flex flex-wrap justify-between gap-4">
                            <dt className="text-muted-foreground">Payout number</dt>
                            <dd className="font-mono">{r.payoutNumber || "—"}</dd>
                          </div>
                          <div className="flex flex-wrap justify-between gap-4">
                            <dt className="text-muted-foreground">Withdrawals</dt>
                            <dd>{r.payoutCount}</dd>
                          </div>
                          {r.facebookPage && (
                            <div className="flex flex-wrap justify-between gap-4">
                              <dt className="text-muted-foreground">Facebook</dt>
                              <dd className="truncate max-w-40">{r.facebookPage}</dd>
                            </div>
                          )}
                          <Link href={`/admin/payouts?search=${encodeURIComponent(r.email)}`} className="inline-block pt-1 text-xs font-bold uppercase tracking-widest text-bindu-orange hover:text-bindu-navy">
                            View payouts →
                          </Link>
                        </dl>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            )
          })}
        </TableBody>
      </Table>

      <Dialog open={!!target} onOpenChange={(o) => { if (!o && !saving) setTarget(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit reseller{target ? `: ${target.name}` : ""}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="rs-shop" className="text-xs font-semibold">
                Shop / brand name
              </label>
              <Input id="rs-shop" value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="e.g. Trendy Outfit BD" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="rs-pct" className="text-xs font-semibold">
                Wholesale discount (% off retail price)
              </label>
              <Input id="rs-pct" type="number" min="0" max="80" step="0.5" value={discountPct} onChange={(e) => setDiscountPct(e.target.value)} className="font-mono" required />
              <p className="text-xs text-muted-foreground">
                Sets the reseller&apos;s base cost. Their profit is the customer price minus this wholesale price.
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Account status</label>
              <Select value={status} onValueChange={(v) => v && setStatus(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s[0] + s.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarget(null)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
