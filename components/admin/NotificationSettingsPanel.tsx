"use client"

import { useEffect, useState } from "react"
import { BellRing, BellOff, Volume2, VolumeX, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"

export const SOUND_KEY = "admin_notify_sound"

export function playNotificationSound() {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext
    const ctx = new Ctx()
    const now = ctx.currentTime
    ;[880, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, now + i * 0.14)
      gain.gain.exponentialRampToValueAtTime(0.25, now + i * 0.14 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + i * 0.14)
      osc.stop(now + i * 0.14 + 0.25)
    })
    setTimeout(() => ctx.close(), 800)
  } catch {
    /* audio blocked until the user interacts with the page */
  }
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export default function NotificationSettingsPanel({
  soundOn,
  onSoundChange,
}: {
  soundOn: boolean
  onSoundChange: (v: boolean) => void
}) {
  const [events, setEvents] = useState<{ key: string; label: string }[]>([])
  const [prefs, setPrefs] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [pushState, setPushState] = useState<"unsupported" | "off" | "on" | "denied" | "busy">("off")

  useEffect(() => {
    fetch("/api/admin/notifications/prefs")
      .then((r) => r.json())
      .then((d) => {
        setEvents(d.events || [])
        setPrefs(d.prefs || {})
      })
      .catch(() => {})
      .finally(() => setLoading(false))

    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setPushState("unsupported")
    if (Notification.permission === "denied") return setPushState("denied")
    navigator.serviceWorker
      .getRegistration("/sw.js")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setPushState(sub ? "on" : "off"))
      .catch(() => {})
  }, [])

  const togglePref = (key: string) => {
    const next = { ...prefs, [key]: !prefs[key] }
    setPrefs(next)
    fetch("/api/admin/notifications/prefs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefs: next }),
    }).catch(() => toast.error("Could not save"))
  }

  const toggleSound = () => {
    const next = !soundOn
    onSoundChange(next)
    if (next) playNotificationSound()
  }

  const enablePush = async () => {
    setPushState("busy")
    try {
      const perm = await Notification.requestPermission()
      if (perm !== "granted") return setPushState(perm === "denied" ? "denied" : "off")
      const reg = await navigator.serviceWorker.register("/sw.js")
      await navigator.serviceWorker.ready
      const { publicKey } = await (await fetch("/api/admin/push/key")).json()
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) })
      const res = await fetch("/api/admin/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      })
      if (!res.ok) throw new Error("Subscribe failed")
      setPushState("on")
      toast.success("Browser alerts are on for this device")
    } catch {
      setPushState("off")
      toast.error("Could not enable browser alerts")
    }
  }

  const disablePush = async () => {
    setPushState("busy")
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js")
      const sub = await reg?.pushManager.getSubscription()
      if (sub) {
        await fetch("/api/admin/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        })
        await sub.unsubscribe()
      }
    } finally {
      setPushState("off")
    }
  }

  return (
    <div className="border-b bg-muted/30 px-3.5 py-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">Sound for new alerts</span>
        <button
          type="button"
          onClick={toggleSound}
          className={cn("flex items-center gap-1 rounded-full border px-2.5 py-1", soundOn ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "text-muted-foreground")}
        >
          {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          {soundOn ? "On" : "Off"}
        </button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">Browser alerts (tab closed)</span>
        {pushState === "unsupported" && <span className="text-muted-foreground">Not supported here</span>}
        {pushState === "denied" && <span className="text-red-600">Blocked in browser settings</span>}
        {pushState === "busy" && <Loader2 className="h-4 w-4 animate-spin" />}
        {pushState === "off" && (
          <button type="button" onClick={enablePush} className="flex items-center gap-1 rounded-full border px-2.5 py-1 hover:bg-white">
            <BellRing className="h-3.5 w-3.5" /> Enable
          </button>
        )}
        {pushState === "on" && (
          <button type="button" onClick={disablePush} className="flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-700">
            <BellOff className="h-3.5 w-3.5" /> On · turn off
          </button>
        )}
      </div>

      <div>
        <p className="mb-1.5 font-medium">Alert me about</p>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        ) : (
          <div className="space-y-1.5">
            {events.map((e) => (
              <label key={e.key} className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={prefs[e.key] !== false} onChange={() => togglePref(e.key)} className="h-3.5 w-3.5 accent-[#071B3B]" />
                <span>{e.label}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
