"use client"

import { useState } from "react"
import { formatDate, formatDateTime } from "@/lib/dhaka"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import {
  Building,
  Calendar,
  Clock,
  DollarSign,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Search,
  Zap,
} from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

type Delivery = {
  id: string
  orderId: string
  orderNumber: string
  customerName: string
  shippingPhone?: string | null
  courier: string
  consignmentId: string | null
  trackingCode: string | null
  status: string
  courierStatus?: string
  createdAt: string
}

type TimelineInfo = {
  invoice: string
  consignmentId?: string | null
  trackingCode?: string | null
  liveStatus?: string | null
}

const STATUS_LABEL: Record<string, string> = {
  AWAITING: "Awaiting pickup",
  IN_TRANSIT: "In transit",
  DELIVERED: "Delivered",
  PARTIAL: "Partial delivery",
  FAILED: "Failed / returned",
  CANCELLED: "Cancelled",
}

const trackUrl = (code: string) => (code.startsWith("http") ? code : `https://steadfast.com.bd/t/${code}`)

const statusColor = (status: string) => {
  switch (status.toUpperCase()) {
    case "DELIVERED":
      return "bg-green-500 text-white"
    case "PARTIAL":
      return "bg-teal-500 text-white"
    case "FAILED":
    case "RETURNED":
    case "CANCELLED":
      return "bg-red-500 text-white"
    case "IN_TRANSIT":
    case "PICKED_UP":
      return "bg-blue-500 text-white"
    default:
      return "bg-neutral-500 text-white"
  }
}

const labelCls = "mb-1 block text-xs font-bold uppercase tracking-wider text-neutral-600"

export function DeliveryClient({
  data,
  stats,
  disagreements,
  isConfigured = true,
}: {
  data: Delivery[]
  stats: {
    totalSent: number
    awaiting: number
    awaitingValue: number
    inTransit: number
    inTransitValue: number
    delivered: number
    deliveredValue: number
    partial: number
    partialValue: number
    failed: number
    failedValue: number
    cancelled: number
    cancelledValue: number
  }
  disagreements: number
  isConfigured?: boolean
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [refreshing, setRefreshing] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  // Balance / payouts (loaded only on explicit click)
  const [balance, setBalance] = useState<number | null>(null)
  const [payouts, setPayouts] = useState<any[]>([])
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [isPayoutsOpen, setIsPayoutsOpen] = useState(false)

  // Pickup
  const [isPickupOpen, setIsPickupOpen] = useState(false)
  const [pickupAddress, setPickupAddress] = useState("")
  const [pickupNote, setPickupNote] = useState("")
  const [pickupPhone, setPickupPhone] = useState("")
  const [submittingPickup, setSubmittingPickup] = useState(false)
  const [confirmPickup, setConfirmPickup] = useState(false)

  // Returns
  const [isReturnsOpen, setIsReturnsOpen] = useState(false)
  const [returnRequests, setReturnRequests] = useState<any[]>([])
  const [loadingReturns, setLoadingReturns] = useState(false)
  const [returnConsignment, setReturnConsignment] = useState("")
  const [returnReason, setReturnReason] = useState("")
  const [submittingReturn, setSubmittingReturn] = useState(false)
  const [confirmReturn, setConfirmReturn] = useState(false)

  // Timeline
  const [timelineInfo, setTimelineInfo] = useState<TimelineInfo | null>(null)
  const [timelineSteps, setTimelineSteps] = useState<any[]>([])
  const [loadingTimeline, setLoadingTimeline] = useState(false)

  // Police stations
  const [isStationsOpen, setIsStationsOpen] = useState(false)
  const [districts, setDistricts] = useState<any[]>([])
  const [stationSearch, setStationSearch] = useState("")
  const [loadingStations, setLoadingStations] = useState(false)

  const guardConfigured = () => {
    if (!isConfigured) {
      toast.error("Not configured: add the Steadfast/Packzy keys in Settings → Shipping")
      return false
    }
    return true
  }

  const handleFilterChange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value !== "all") params.set(key, value)
    else params.delete(key)
    router.push(`/admin/delivery?${params.toString()}`, { scroll: false })
  }

  const fetchBalance = async () => {
    if (!guardConfigured()) return
    setLoadingBalance(true)
    try {
      const res = await fetch("/api/admin/delivery/packzy/payouts")
      const json = await res.json()
      if (res.ok) {
        setBalance(Number(json.balance ?? 0))
        setPayouts(Array.isArray(json.payments) ? json.payments : [])
      } else {
        toast.error(json.error || "Failed to load balance")
      }
    } catch {
      toast.error("Network error while loading balance")
    } finally {
      setLoadingBalance(false)
    }
  }

  const openPayouts = () => {
    if (!guardConfigured()) return
    setIsPayoutsOpen(true)
    if (balance === null) fetchBalance()
  }

  const handleRefreshStatus = async (orderId: string) => {
    if (!guardConfigured()) return
    setRefreshing(orderId)
    try {
      const res = await fetch(`/api/admin/delivery/${orderId}/refresh`, { method: "POST" })
      const json = await res.json().catch(() => ({}))
      if (res.ok) {
        toast.success(`Status synced${json.delivery?.status ? `: ${json.delivery.status}` : ""}`)
        router.refresh()
      } else {
        toast.error(json.error || "Failed to refresh status")
      }
    } catch {
      toast.error("Error refreshing status")
    } finally {
      setRefreshing(null)
    }
  }

  const openTimeline = async (d: Delivery) => {
    const base: TimelineInfo = {
      invoice: d.orderNumber,
      consignmentId: d.consignmentId,
      trackingCode: d.trackingCode,
      liveStatus: d.courierStatus ?? d.status,
    }
    setTimelineInfo(base)
    setTimelineSteps([])
    if (!isConfigured) return // dialog explains; no live call without keys
    setLoadingTimeline(true)
    try {
      const res = await fetch(`/api/admin/delivery/packzy/timeline?invoice=${encodeURIComponent(d.orderNumber)}`)
      const json = await res.json()
      if (res.ok && Array.isArray(json.timeline)) {
        setTimelineSteps(json.timeline)
        setTimelineInfo({
          invoice: d.orderNumber,
          consignmentId: json.consignmentId || d.consignmentId,
          trackingCode: json.trackingCode || d.trackingCode,
          liveStatus: json.liveStatus || d.courierStatus || d.status,
        })
      }
    } catch {
      toast.error("Failed to load timeline")
    } finally {
      setLoadingTimeline(false)
    }
  }

  const submitPickup = async () => {
    setSubmittingPickup(true)
    try {
      const res = await fetch("/api/admin/delivery/packzy/pickups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickup_address: pickupAddress.trim(),
          note: pickupNote.trim(),
          phone: pickupPhone.trim(),
        }),
      })
      const json = await res.json()
      if (res.ok && json.success) {
        toast.success(json.message || "Pickup request scheduled")
        setIsPickupOpen(false)
        setPickupAddress("")
        setPickupNote("")
      } else {
        toast.error(json.error || "Failed to schedule pickup")
      }
    } catch {
      toast.error("Network error")
    } finally {
      setSubmittingPickup(false)
      setConfirmPickup(false)
    }
  }

  const loadReturns = async () => {
    setLoadingReturns(true)
    try {
      const res = await fetch("/api/admin/delivery/packzy/returns")
      const json = await res.json()
      if (res.ok && Array.isArray(json.data)) setReturnRequests(json.data)
      else if (!res.ok) toast.error(json.error || "Failed to load return requests")
    } catch {
      toast.error("Failed to load return requests")
    } finally {
      setLoadingReturns(false)
    }
  }

  const openReturns = () => {
    if (!guardConfigured()) return
    setIsReturnsOpen(true)
    loadReturns()
  }

  const submitReturn = async () => {
    setSubmittingReturn(true)
    try {
      const res = await fetch("/api/admin/delivery/packzy/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consignment_id: returnConsignment.trim(),
          reason: returnReason.trim() || "Admin Initiated Return",
        }),
      })
      const json = await res.json()
      if (res.ok && json.success) {
        toast.success(json.message || "Return request created")
        setReturnConsignment("")
        setReturnReason("")
        loadReturns()
      } else {
        toast.error(json.error || "Failed to create return request")
      }
    } catch {
      toast.error("Network error")
    } finally {
      setSubmittingReturn(false)
      setConfirmReturn(false)
    }
  }

  const openStations = async () => {
    if (!guardConfigured()) return
    setIsStationsOpen(true)
    if (districts.length === 0) {
      setLoadingStations(true)
      try {
        const res = await fetch("/api/admin/delivery/packzy/police-stations")
        const json = await res.json()
        if (res.ok && Array.isArray(json.districts)) setDistricts(json.districts)
        else if (!res.ok) toast.error(json.error || "Failed to load police stations")
      } catch {
        toast.error("Failed to load police stations")
      } finally {
        setLoadingStations(false)
      }
    }
  }

  const filtered = data.filter((d) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      d.orderNumber.toLowerCase().includes(q) ||
      d.customerName.toLowerCase().includes(q) ||
      (d.consignmentId || "").toLowerCase().includes(q) ||
      (d.trackingCode || "").toLowerCase().includes(q) ||
      (d.shippingPhone || "").includes(q)
    )
  })

  const rowActions = (d: Delivery) => (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => openTimeline(d)} className="gap-1">
        <Clock className="h-3.5 w-3.5" /> Timeline
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => handleRefreshStatus(d.orderId)}
        disabled={refreshing === d.orderId || !d.consignmentId}
        className="gap-1"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", refreshing === d.orderId && "animate-spin")} />
        {refreshing === d.orderId ? "Syncing..." : "Sync"}
      </Button>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Packzy console bar */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#071B3B] text-[#FF6A00]">
              <Zap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold">Packzy / Steadfast Gateway</h2>
              <p className="text-xs text-muted-foreground">
                {!isConfigured
                  ? "Not configured — add keys in Settings → Shipping"
                  : balance !== null
                    ? <>Balance: <span className="font-mono font-bold text-foreground">৳{balance.toLocaleString()}</span></>
                    : "Open Payouts to load the live balance"}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <Button variant="outline" size="sm" onClick={openPayouts} className="gap-1.5">
              <DollarSign className="h-3.5 w-3.5" /> Payouts
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => (guardConfigured() ? setIsPickupOpen(true) : undefined)}
              className="gap-1.5"
            >
              <Calendar className="h-3.5 w-3.5" /> Pickup
            </Button>
            <Button variant="outline" size="sm" onClick={openReturns} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" /> Returns
            </Button>
            <Button variant="outline" size="sm" onClick={openStations} className="gap-1.5">
              <Building className="h-3.5 w-3.5" /> Zones
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPI cards */}
      {disagreements > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {disagreements} parcel{disagreements === 1 ? "" : "s"} where the order status and the courier status disagree (for example
          order Shipped while the courier is still Pending). Use each row&apos;s sync button to refresh from Steadfast.
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-7">
        {[
          { label: "Total parcels", count: stats.totalSent, value: null as number | null, cls: "" },
          { label: "Awaiting pickup", count: stats.awaiting, value: stats.awaitingValue, cls: "text-amber-600" },
          { label: "In transit", count: stats.inTransit, value: stats.inTransitValue, cls: "text-blue-600" },
          { label: "Delivered", count: stats.delivered, value: stats.deliveredValue, cls: "text-green-600" },
          { label: "Partial delivery", count: stats.partial, value: stats.partialValue, cls: "text-teal-600" },
          { label: "Failed / returned", count: stats.failed, value: stats.failedValue, cls: "text-red-600" },
          { label: "Cancelled", count: stats.cancelled, value: stats.cancelledValue, cls: "text-neutral-600" },
        ].map((c) => (
          <Card key={c.label}>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">{c.label}</CardTitle></CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${c.cls}`}>{c.count}</div>
              {c.value != null && (
                <p className="mt-0.5 text-xs text-muted-foreground">৳{Math.round(c.value).toLocaleString()}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        All parcels, all time. Status combines the order and courier status, so these match the Orders page. Delivered
        and partial values are Net Sales (items minus discount, as on Reports); other values are item value without delivery charge.
      </p>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search order, customer, tracking..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9"
          />
        </div>
        <Select value={searchParams.get("courier") || "all"} onValueChange={(v) => handleFilterChange("courier", v || "")}>
          <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Courier" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Couriers</SelectItem>
            <SelectItem value="PATHAO">Pathao</SelectItem>
            <SelectItem value="STEADFAST">Steadfast</SelectItem>
          </SelectContent>
        </Select>
        <Select value={searchParams.get("status") || "all"} onValueChange={(v) => handleFilterChange("status", v || "")}>
          <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="AWAITING">Awaiting pickup</SelectItem>
            <SelectItem value="IN_TRANSIT">In transit</SelectItem>
            <SelectItem value="DELIVERED">Delivered</SelectItem>
            <SelectItem value="PARTIAL">Partial delivery</SelectItem>
            <SelectItem value="FAILED">Failed / returned</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <p className="rounded-md border bg-white p-6 text-center text-sm text-muted-foreground">No deliveries found.</p>
        ) : (
          filtered.map((d) => (
            <div key={d.id} className="space-y-2 rounded-md border bg-white p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/admin/orders/${d.orderId}`} className="font-mono text-sm font-bold">#{d.orderNumber}</Link>
                  <p className="truncate text-sm">{d.customerName}</p>
                  {d.shippingPhone && <p className="text-xs text-muted-foreground">{d.shippingPhone}</p>}
                </div>
                <Badge variant="secondary" className={statusColor(d.status)}>{STATUS_LABEL[d.status] ?? d.status}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {d.courier}
                {d.consignmentId ? ` · CID ${d.consignmentId}` : ""}
                {d.trackingCode ? ` · ${d.trackingCode}` : ""}
              </p>
              {rowActions(d)}
            </div>
          ))
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden rounded-md border bg-white md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order #</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Courier</TableHead>
              <TableHead className="hidden lg:table-cell">Consignment ID</TableHead>
              <TableHead>Tracking Code</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="h-24 text-center">No deliveries found.</TableCell></TableRow>
            ) : (
              filtered.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">
                    <Link href={`/admin/orders/${d.orderId}`} className="hover:underline">{d.orderNumber}</Link>
                  </TableCell>
                  <TableCell>
                    <p className="max-w-[160px] truncate">{d.customerName}</p>
                    {d.shippingPhone && <p className="text-[11px] text-muted-foreground">{d.shippingPhone}</p>}
                  </TableCell>
                  <TableCell>
                    <Badge variant={d.courier === "PATHAO" ? "destructive" : "default"}>{d.courier}</Badge>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">{d.consignmentId || "-"}</TableCell>
                  <TableCell>
                    {d.trackingCode ? (
                      <a href={trackUrl(d.trackingCode)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                        {d.trackingCode} <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : "-"}
                  </TableCell>
                  <TableCell suppressHydrationWarning>{formatDate(d.createdAt)}</TableCell>
                  <TableCell><Badge variant="secondary" className={statusColor(d.status)}>{STATUS_LABEL[d.status] ?? d.status}</Badge></TableCell>
                  <TableCell className="text-right">{rowActions(d)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Payouts */}
      <Dialog open={isPayoutsOpen} onOpenChange={setIsPayoutsOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Packzy Payout Settlements</DialogTitle>
            <DialogDescription>Funds settled from completed COD deliveries.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border bg-emerald-50 p-4">
              <div>
                <p className="text-xs font-semibold uppercase text-emerald-700">Available COD Balance</p>
                <p className="font-mono text-2xl font-bold text-emerald-900">৳{(balance ?? 0).toLocaleString()}</p>
              </div>
              <Button size="sm" variant="outline" onClick={fetchBalance} disabled={loadingBalance} className="gap-1">
                <RefreshCw className={cn("h-3 w-3", loadingBalance && "animate-spin")} /> Refresh
              </Button>
            </div>
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-muted/50 font-bold uppercase text-muted-foreground">
                  <tr>
                    <th className="p-3">Payment ID</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Parcels</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {loadingBalance && payouts.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Loading...</td></tr>
                  ) : payouts.length === 0 ? (
                    <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No payout history yet.</td></tr>
                  ) : (
                    payouts.map((p, i) => (
                      <tr key={i}>
                        <td className="p-3 font-mono font-bold">{p.payment_id || p.id || "—"}</td>
                        <td className="p-3 font-mono font-bold text-emerald-700">৳{Number(p.amount || 0).toLocaleString()}</td>
                        <td className="p-3">{p.parcels_count || p.parcels?.length || "—"}</td>
                        <td className="p-3">{p.status || "Settled"}</td>
                        <td className="p-3 whitespace-nowrap">{p.created_at || p.date || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Pickup */}
      <Dialog open={isPickupOpen} onOpenChange={(o) => { setIsPickupOpen(o); if (!o) setConfirmPickup(false) }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Schedule Rider Pickup</DialogTitle>
            <DialogDescription>Ask Packzy to send a rider to collect parcels.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className={labelCls}>Pickup address *</label>
              <textarea
                rows={3}
                value={pickupAddress}
                onChange={(e) => { setPickupAddress(e.target.value); setConfirmPickup(false) }}
                placeholder="Warehouse / shop address"
                className="w-full rounded-md border bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-[#FF6A00]/30"
              />
            </div>
            <div>
              <label className={labelCls}>Contact phone (optional)</label>
              <Input value={pickupPhone} onChange={(e) => setPickupPhone(e.target.value)} placeholder="017xxxxxxxx" className="w-full" />
            </div>
            <div>
              <label className={labelCls}>Note for rider (optional)</label>
              <Input value={pickupNote} onChange={(e) => setPickupNote(e.target.value)} placeholder="e.g. 10 parcels ready" className="w-full" />
            </div>
            {confirmPickup && (
              <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-900">
                This sends a real pickup request to Packzy. Press confirm to proceed.
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsPickupOpen(false)}>Cancel</Button>
              {!confirmPickup ? (
                <Button
                  size="sm"
                  disabled={!pickupAddress.trim()}
                  onClick={() => setConfirmPickup(true)}
                  className="bg-[#FF6A00] text-white hover:bg-[#e55f00]"
                >
                  Request pickup
                </Button>
              ) : (
                <Button size="sm" disabled={submittingPickup} onClick={submitPickup} className="bg-[#071B3B] text-white hover:bg-[#0a2858]">
                  {submittingPickup ? "Sending..." : "Confirm & send"}
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Returns */}
      <Dialog open={isReturnsOpen} onOpenChange={(o) => { setIsReturnsOpen(o); if (!o) setConfirmReturn(false) }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Return Requests</DialogTitle>
            <DialogDescription>Create and monitor courier return requests.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
              <h4 className="text-xs font-bold uppercase">New return request</h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  placeholder="Consignment ID"
                  value={returnConsignment}
                  onChange={(e) => { setReturnConsignment(e.target.value); setConfirmReturn(false) }}
                  className="w-full font-mono"
                />
                <Input placeholder="Reason" value={returnReason} onChange={(e) => setReturnReason(e.target.value)} className="w-full" />
              </div>
              {confirmReturn && (
                <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-900">
                  This creates a real return request at Packzy for consignment {returnConsignment.trim()}.
                </p>
              )}
              <div className="flex justify-end">
                {!confirmReturn ? (
                  <Button size="sm" disabled={!returnConsignment.trim()} onClick={() => setConfirmReturn(true)} className="bg-[#FF6A00] text-white hover:bg-[#e55f00]">
                    Submit return
                  </Button>
                ) : (
                  <Button size="sm" disabled={submittingReturn} onClick={submitReturn} className="bg-[#071B3B] text-white hover:bg-[#0a2858]">
                    {submittingReturn ? "Submitting..." : "Confirm & submit"}
                  </Button>
                )}
              </div>
            </div>
            <div className="max-h-60 overflow-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-muted/50 font-bold uppercase text-muted-foreground">
                  <tr><th className="p-3">ID / CID</th><th className="p-3">Reason</th><th className="p-3">Status</th><th className="p-3">Date</th></tr>
                </thead>
                <tbody className="divide-y">
                  {loadingReturns ? (
                    <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">Loading...</td></tr>
                  ) : returnRequests.length === 0 ? (
                    <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No return requests.</td></tr>
                  ) : (
                    returnRequests.map((r, i) => (
                      <tr key={i}>
                        <td className="p-3 font-mono font-bold">{r.consignment_id || r.id}</td>
                        <td className="p-3">{r.reason || "—"}</td>
                        <td className="p-3">{r.status || "Pending"}</td>
                        <td className="p-3 whitespace-nowrap">{r.created_at || "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Timeline */}
      <Dialog open={!!timelineInfo} onOpenChange={(o) => !o && setTimelineInfo(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Parcel Movement</DialogTitle>
            <DialogDescription>Courier log for order #{timelineInfo?.invoice}</DialogDescription>
          </DialogHeader>
          {timelineInfo && (
            <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Consignment ID</span><span className="font-mono font-bold">{timelineInfo.consignmentId || "—"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Tracking code</span><span className="font-mono font-bold">{timelineInfo.trackingCode || "—"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className="font-bold uppercase">{timelineInfo.liveStatus || "PENDING"}</span></div>
              {timelineInfo.trackingCode && (
                <a href={trackUrl(timelineInfo.trackingCode)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 pt-1 font-semibold text-blue-600 hover:underline">
                  Open live tracker <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
          {!isConfigured ? (
            <p className="py-4 text-center text-xs text-muted-foreground">Not configured: add the Steadfast/Packzy keys in Settings → Shipping to load the live timeline.</p>
          ) : loadingTimeline ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              <RefreshCw className="mx-auto mb-2 h-5 w-5 animate-spin" /> Fetching live log...
            </div>
          ) : timelineSteps.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">No movement recorded yet.</p>
          ) : (
            <div className="relative space-y-4 pl-6 before:absolute before:bottom-2 before:left-2 before:top-2 before:w-0.5 before:bg-border">
              {timelineSteps.map((s, i) => {
                const when = s.updated_at || s.created_at || s.time
                return (
                  <div key={i} className="relative text-xs">
                    <div className="absolute -left-6 top-1 h-2.5 w-2.5 rounded-full bg-[#FF6A00] ring-4 ring-orange-50" />
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-bold capitalize">{s.status ? String(s.status).replace(/_/g, " ") : "Update"}</span>
                      {when && <span className="font-mono text-[10.5px] text-muted-foreground" suppressHydrationWarning>{new Date(when).toLocaleString("en-BD", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>}
                    </div>
                    {s.message && <p className="mt-0.5 text-muted-foreground">{s.message}</p>}
                    {s.hub && <p className="mt-0.5 text-[11px] text-muted-foreground">Hub: {s.hub}</p>}
                  </div>
                )
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Police stations */}
      <Dialog open={isStationsOpen} onOpenChange={setIsStationsOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Delivery Zones & Police Stations</DialogTitle>
            <DialogDescription>Districts and thanas served by Packzy.</DialogDescription>
          </DialogHeader>
          <Input placeholder="Filter by district or thana..." value={stationSearch} onChange={(e) => setStationSearch(e.target.value)} className="w-full" />
          <div className="min-h-0 flex-1 divide-y overflow-y-auto rounded-lg border">
            {loadingStations ? (
              <div className="p-8 text-center text-xs text-muted-foreground">Loading directory...</div>
            ) : (
              districts
                .filter((d) => {
                  if (!stationSearch) return true
                  const q = stationSearch.toLowerCase()
                  return d.name?.toLowerCase().includes(q) || d.policestations?.some((ps: any) => ps.name?.toLowerCase().includes(q))
                })
                .map((d) => (
                  <div key={d.id} className="p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold">{d.name} District</span>
                      <span className="rounded bg-muted px-2 py-0.5 font-mono text-[10px]">{d.policestations?.length || 0} thanas</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(d.policestations || []).map((ps: any) => (
                        <span key={ps.id} className="rounded-md border bg-white px-2 py-0.5 text-[11px]">{ps.name}</span>
                      ))}
                    </div>
                  </div>
                ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
