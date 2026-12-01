"use client"

import { useState, useEffect, useRef } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import Link from "next/link"
import { Settings2, Bell, ShoppingCart, PackageX, RotateCcw, Undo2, UserPlus, Mail, CheckCheck, Loader2, Package2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import NotificationSettingsPanel, { SOUND_KEY, playNotificationSound } from "@/components/admin/NotificationSettingsPanel"

type Notification = {
  id: string
  type: string
  title: string
  message: string
  link: string | null
  createdAt: string
  read: boolean
}

type Summary = { pendingOrders: number; lowStock: number; pendingReturns: number }

const TYPE_ICON: Record<string, any> = {
  new_order: ShoppingCart,
  low_stock: PackageX,
  order_cancelled: RotateCcw,
  order_returned: Undo2,
  new_customer: UserPlus,
  new_contact_message: Mail,
}

const TYPE_COLOR: Record<string, string> = {
  new_order: "bg-emerald-50 text-emerald-600",
  low_stock: "bg-amber-50 text-amber-600",
  order_cancelled: "bg-rose-50 text-rose-600",
  order_returned: "bg-rose-50 text-rose-600",
  new_customer: "bg-blue-50 text-blue-600",
  new_contact_message: "bg-indigo-50 text-indigo-600",
}

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return "just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString("en-BD")
}

export default function AdminNotificationBell() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [summary, setSummary] = useState<Summary>({ pendingOrders: 0, lowStock: 0, pendingReturns: 0 })
  const ref = useRef<HTMLDivElement>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const seenIds = useRef<Set<string> | null>(null)
  const soundRef = useRef(true)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SOUND_KEY)
      const on = saved !== "0"
      setSoundOn(on)
      soundRef.current = on
    } catch { /* default on */ }
  }, [])

  const changeSound = (on: boolean) => {
    setSoundOn(on)
    soundRef.current = on
    try {
      localStorage.setItem(SOUND_KEY, on ? "1" : "0")
    } catch { /* ignore */ }
  }

  // Live updates: every 30s (tab visible) fetch the light payload; brand-new unread alerts pop up as a toast + sound.
  const applyPayload = (d: any, announce: boolean) => {
    const list: Notification[] = d.notifications || []
    if (announce && seenIds.current) {
      const fresh = list.filter((n) => !n.read && !seenIds.current!.has(n.id)).reverse()
      fresh.slice(0, 3).forEach((n) =>
        toast(n.title, {
          description: n.message,
          action: n.link ? { label: "Open", onClick: () => (window.location.href = n.link!) } : undefined,
          duration: 8000,
        })
      )
      if (fresh.length > 0 && soundRef.current) playNotificationSound()
    }
    seenIds.current = new Set(list.map((n) => n.id))
    setNotifications(list)
    setUnreadCount(d.unreadCount || 0)
    setSummary({ pendingOrders: d.pendingOrders || 0, lowStock: d.lowStock || 0, pendingReturns: d.pendingReturns || 0 })
  }

  useEffect(() => {
    const poll = async () => {
      if (document.visibilityState !== "visible") return
      try {
        const res = await fetch("/api/admin/notifications/poll")
        if (res.ok) applyPayload(await res.json(), true)
      } catch { /* offline: try again next tick */ }
    }
    const id = setInterval(poll, 30000)
    document.addEventListener("visibilitychange", poll)
    return () => {
      clearInterval(id)
      document.removeEventListener("visibilitychange", poll)
    }
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/notifications")
      if (res.ok) {
        applyPayload(await res.json(), false)
      }
    } catch {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    window.addEventListener("focus", load)
    return () => window.removeEventListener("focus", load)
  }, [])

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const toggleOpen = () => {
    const next = !open
    setOpen(next)
    if (next) load()
  }

  const markRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    setUnreadCount((prev) => Math.max(0, prev - 1))
    fetch(`/api/admin/notifications/${id}/read`, { method: "POST" }).catch(() => {})
  }

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    setUnreadCount(0)
    fetch("/api/admin/notifications/read-all", { method: "POST" }).catch(() => {})
  }

  const badge = unreadCount + summary.pendingOrders + summary.lowStock + summary.pendingReturns > 0
    ? unreadCount || summary.pendingOrders + summary.lowStock + summary.pendingReturns
    : 0

  const chips: { label: string; count: number; href: string; cls: string; icon: any }[] = [
    { label: "pending", count: summary.pendingOrders, href: "/admin/orders?status=PENDING", cls: "bg-blue-50 text-blue-700", icon: ShoppingCart },
    { label: "low stock", count: summary.lowStock, href: "/admin/inventory", cls: "bg-amber-50 text-amber-700", icon: Package2 },
    { label: "returns", count: summary.pendingReturns, href: "/admin/returns", cls: "bg-red-50 text-red-700", icon: RotateCcw },
  ].filter((c) => c.count > 0)

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={toggleOpen}
        aria-label="Notifications"
        className="relative flex h-8 w-8 items-center justify-center rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
      >
        <Bell className="h-4 w-4" />
        {badge > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-0.5 text-[10px] font-bold text-white leading-none">
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-2 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-1 sm:w-96 max-h-[75vh] flex flex-col rounded-xl border bg-popover shadow-lg z-50 overflow-hidden text-xs">
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b">
            <p className="text-sm font-semibold">Notifications</p>
            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              title="Notification settings"
              aria-label="Notification settings"
              className={cn("ml-auto mr-2 rounded p-1 text-muted-foreground hover:text-foreground", showSettings && "bg-muted text-foreground")}
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          {showSettings && <NotificationSettingsPanel soundOn={soundOn} onSoundChange={changeSound} />}

          {chips.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-3.5 py-2 border-b">
              {chips.map((c) => (
                <Link
                  key={c.label}
                  href={c.href}
                  onClick={() => setOpen(false)}
                  className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", c.cls)}
                >
                  <c.icon className="h-3 w-3" /> {c.count} {c.label}
                </Link>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {loading && notifications.length === 0 ? (
              <div className="divide-y" role="status" aria-label="Loading notifications">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="flex gap-3 p-3">
                    <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground">
                <Bell className="h-6 w-6 mx-auto mb-2 opacity-30" />
                No notifications yet
              </div>
            ) : (
              notifications.map((n) => {
                const Icon = TYPE_ICON[n.type] || Bell
                const content = (
                  <div
                    className={cn(
                      "flex items-start gap-2.5 px-3.5 py-2.5 border-b hover:bg-muted/60 transition-colors cursor-pointer",
                      !n.read && "bg-amber-50/40"
                    )}
                    onClick={() => !n.read && markRead(n.id)}
                  >
                    <div className={cn("h-7 w-7 rounded-lg flex items-center justify-center shrink-0", TYPE_COLOR[n.type] || "bg-muted text-muted-foreground")}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate", !n.read && "font-semibold")}>{n.title}</p>
                      <p className="text-muted-foreground text-[11px] mt-0.5 line-clamp-2">{n.message}</p>
                      <p className="text-muted-foreground/70 text-[10px] mt-1">{timeAgo(n.createdAt)}</p>
                    </div>
                    {!n.read && <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />}
                  </div>
                )
                return n.link ? (
                  <Link key={n.id} href={n.link} onClick={() => setOpen(false)}>
                    {content}
                  </Link>
                ) : (
                  <div key={n.id}>{content}</div>
                )
              })
            )}
          </div>

          <div className="border-t px-3.5 py-2.5">
            <Link href="/admin/audit-log" onClick={() => setOpen(false)} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
              View audit log →
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
