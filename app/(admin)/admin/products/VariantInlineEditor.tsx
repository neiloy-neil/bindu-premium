"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export type VariantRow = {
  id: string
  size: string
  color: string
  sku: string
  stock: number
  price: number
  costPrice: number
}

const margin = (price: number, cost: number) => (price > 0 ? ((price - cost) / price) * 100 : null)

type Draft = { price: string; costPrice: string; stock: string }

export default function VariantInlineEditor({ productId, variants }: { productId: string; variants: VariantRow[] }) {
  const router = useRouter()
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(
      variants.map((v) => [v.id, { price: String(v.price), costPrice: String(v.costPrice), stock: String(v.stock) }])
    )
  )
  const [savingId, setSavingId] = useState<string | null>(null)

  const setField = (id: string, field: keyof Draft, value: string) =>
    setDrafts((d) => ({ ...d, [id]: { ...d[id], [field]: value } }))

  const isDirty = (v: VariantRow) => {
    const d = drafts[v.id]
    return d.price !== String(v.price) || d.costPrice !== String(v.costPrice) || d.stock !== String(v.stock)
  }

  const save = async (v: VariantRow) => {
    const d = drafts[v.id]
    const price = Number(d.price)
    const costPrice = Number(d.costPrice)
    const stock = Number(d.stock)
    if (d.price.trim() === "" || !Number.isFinite(price) || price < 0) return toast.error("Enter a valid price")
    if (d.costPrice.trim() === "" || !Number.isFinite(costPrice) || costPrice < 0) return toast.error("Enter a valid cost")
    if (d.stock.trim() === "" || !Number.isInteger(stock) || stock < 0) return toast.error("Stock must be a whole number")

    setSavingId(v.id)
    try {
      const res = await fetch(`/api/admin/products/${productId}/variants/${v.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ price, costPrice, stock }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error || "Failed to save variant")
      toast.success(`Saved ${v.size} / ${v.color}`)
      router.refresh()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSavingId(null)
    }
  }

  if (variants.length === 0) {
    return <p className="p-3 text-sm text-muted-foreground">This product has no variants.</p>
  }

  return (
    <div className="space-y-2 bg-muted/30 p-3">
      {variants.map((v) => {
        const d = drafts[v.id]
        const m = margin(Number(d.price), Number(d.costPrice))
        return (
          <div key={v.id} className="grid grid-cols-2 items-end gap-2 rounded-md border bg-white p-3 sm:grid-cols-[1fr_repeat(3,6rem)_5rem_auto]">
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <p className="truncate text-sm font-medium">{v.size} / {v.color}</p>
              <p className="truncate text-xs text-muted-foreground">{v.sku}</p>
            </div>
            <label className="text-xs text-muted-foreground">
              Price
              <Input type="number" min={0} inputMode="decimal" value={d.price} onChange={(e) => setField(v.id, "price", e.target.value)} className="mt-1 w-full" />
            </label>
            <label className="text-xs text-muted-foreground">
              Cost
              <Input type="number" min={0} inputMode="decimal" value={d.costPrice} onChange={(e) => setField(v.id, "costPrice", e.target.value)} className="mt-1 w-full" />
            </label>
            <label className="text-xs text-muted-foreground">
              Stock
              <Input type="number" min={0} inputMode="numeric" value={d.stock} onChange={(e) => setField(v.id, "stock", e.target.value)} className="mt-1 w-full" />
            </label>
            <p className={`text-xs ${m !== null && m < 0 ? "text-red-600" : "text-muted-foreground"}`}>
              Margin {m === null || !Number.isFinite(m) ? "—" : `${m.toFixed(1)}%`}
            </p>
            <Button size="sm" disabled={!isDirty(v) || savingId === v.id} onClick={() => save(v)} className="col-span-2 gap-1 sm:col-span-1">
              <Save className="h-3.5 w-3.5" /> {savingId === v.id ? "Saving..." : "Save"}
            </Button>
          </div>
        )
      })}
    </div>
  )
}
