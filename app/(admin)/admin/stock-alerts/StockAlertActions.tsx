"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { BellRing, Loader2, Send, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function StockAlertActions({
  alertId,
  email,
  inStock,
}: {
  alertId: string
  email: string
  inStock: boolean
}) {
  const router = useRouter()
  const [loading, setLoading] = useState<"notify" | "delete" | null>(null)

  async function run(kind: "notify" | "delete") {
    setLoading(kind)
    try {
      const res =
        kind === "notify"
          ? await fetch(`/api/admin/stock-alerts/${alertId}/notify`, { method: "POST" })
          : await fetch(`/api/admin/stock-alerts/${alertId}`, { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Request failed")
      toast.success(kind === "notify" ? `Notification sent to ${email}` : "Alert removed")
      router.refresh()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {inStock && (
        <Button size="sm" variant="outline" className="gap-1" disabled={!!loading} onClick={() => run("notify")}>
          {loading === "notify" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Notify
        </Button>
      )}
      <Button size="icon" variant="ghost" disabled={!!loading} onClick={() => run("delete")} title="Remove alert">
        {loading === "delete" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 text-bindu-red" />}
      </Button>
    </div>
  )
}

export function NotifyAllButton({ ids }: { ids: string[] }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function notifyAll() {
    if (busy || ids.length === 0) return
    if (!window.confirm(`Email ${ids.length} customer${ids.length === 1 ? "" : "s"} that their item is back in stock?`)) return
    setBusy(true)
    let sent = 0
    let failed = 0
    for (const id of ids) {
      try {
        const res = await fetch(`/api/admin/stock-alerts/${id}/notify`, { method: "POST" })
        res.ok ? sent++ : failed++
      } catch {
        failed++
      }
    }
    setBusy(false)
    if (sent) toast.success(`Sent ${sent} notification${sent === 1 ? "" : "s"}.`)
    if (failed) toast.error(`${failed} could not be sent.`)
    router.refresh()
  }

  return (
    <Button onClick={notifyAll} disabled={busy || ids.length === 0} className="gap-2">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellRing className="h-4 w-4" />}
      Notify all in stock ({ids.length})
    </Button>
  )
}
