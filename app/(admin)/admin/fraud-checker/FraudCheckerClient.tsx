"use client"

import { useState } from "react"
import { Loader2, Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { CustomerRisk } from "@/lib/customerRisk"
import FraudReport from "@/components/admin/FraudReport"

type Result = { risk: CustomerRisk; networkConfigured: boolean }

async function fetchFraud(phone: string, fresh: boolean): Promise<Result> {
  const res = await fetch(`/api/admin/fraud-check?phone=${encodeURIComponent(phone)}${fresh ? "&fresh=1" : ""}`)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || "Fraud check failed")
  return { risk: data.risk, networkConfigured: data.networkConfigured }
}

export default function FraudCheckerClient() {
  const [phone, setPhone] = useState("")
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<Result | null>(null)

  async function check(e: React.FormEvent) {
    e.preventDefault()
    if (loading || !phone.trim()) return
    setLoading(true)
    try {
      setResult(await fetchFraud(phone.trim(), true))
    } catch (err: any) {
      setResult(null)
      toast.error(err.message || "Fraud check failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <form onSubmit={check} className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="01XXXXXXXXX or +8801XXXXXXXXX"
          inputMode="tel"
          autoFocus
          aria-label="Customer phone number"
          className="h-11 flex-1 bg-white font-mono"
        />
        <Button type="submit" disabled={loading || !phone.trim()} className="h-11 w-full gap-2 px-5 sm:w-auto">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          {loading ? "Checking…" : "Check"}
        </Button>
      </form>
      {result && <FraudReport risk={result.risk} networkConfigured={result.networkConfigured} />}
    </div>
  )
}
