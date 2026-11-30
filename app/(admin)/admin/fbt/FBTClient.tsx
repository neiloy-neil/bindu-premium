"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { ChevronUp, Plus, Search, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"

export type FbtProduct = { id: string; name: string; image: string | null }
export type FbtPair = { id: string; productId: string; relatedId: string; sortOrder: number; related: FbtProduct }

type View = "all" | "with" | "without"

function Thumb({ src, name, size }: { src: string | null; name: string; size: number }) {
  return (
    <span className="relative shrink-0 overflow-hidden rounded bg-muted" style={{ width: size, height: size }}>
      {src && <Image src={src} alt={name} fill sizes={`${size}px`} className="object-cover" />}
    </span>
  )
}

export default function FBTClient({ products, initialPairs }: { products: FbtProduct[]; initialPairs: FbtPair[] }) {
  const [pairs, setPairs] = useState<FbtPair[]>(initialPairs)
  const [open, setOpen] = useState<string | null>(null)
  const [query, setQuery] = useState<Record<string, string>>({})
  const [picked, setPicked] = useState<Record<string, FbtProduct | null>>({})
  const [position, setPosition] = useState<Record<string, string>>({})
  const [filter, setFilter] = useState("")
  const [view, setView] = useState<View>("all")
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => setPairs(initialPairs), [initialPairs])

  const byProduct = useMemo(() => {
    const map = new Map<string, FbtPair[]>()
    for (const p of pairs) map.set(p.productId, [...(map.get(p.productId) ?? []), p])
    for (const list of map.values()) list.sort((a, b) => a.sortOrder - b.sortOrder)
    return map
  }, [pairs])

  const withCount = products.filter((p) => (byProduct.get(p.id)?.length ?? 0) > 0).length
  const visible = products.filter((p) => {
    if (filter && !p.name.toLowerCase().includes(filter.toLowerCase())) return false
    const has = (byProduct.get(p.id)?.length ?? 0) > 0
    return view === "all" || (view === "with" ? has : !has)
  })

  async function addPair(productId: string) {
    const related = picked[productId]
    if (!related) return
    const sortOrder = Number(position[productId] || (byProduct.get(productId)?.length ?? 0) + 1)
    setBusy(productId)
    try {
      const res = await fetch("/api/admin/fbt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, relatedId: related.id, sortOrder }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to add suggestion")
      setPairs((prev) => [
        ...prev.filter((p) => !(p.productId === productId && p.relatedId === related.id)),
        { id: data.pair.id, productId, relatedId: related.id, sortOrder: data.pair.sortOrder ?? sortOrder, related },
      ])
      setPicked((s) => ({ ...s, [productId]: null }))
      setQuery((s) => ({ ...s, [productId]: "" }))
      setPosition((s) => ({ ...s, [productId]: "" }))
      toast.success("Suggestion added")
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setBusy(null)
    }
  }

  async function removePair(pair: FbtPair) {
    setBusy(pair.id)
    try {
      const res = await fetch("/api/admin/fbt", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pair.id }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Failed to remove")
      setPairs((prev) => prev.filter((p) => p.id !== pair.id))
      toast.success("Suggestion removed")
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setBusy(null)
    }
  }

  const tabs: { key: View; label: string; count: number }[] = [
    { key: "all", label: "All", count: products.length },
    { key: "with", label: "With suggestions", count: withCount },
    { key: "without", label: "Without", count: products.length - withCount },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter products…" className="pl-9" />
        </div>
        <div role="group" aria-label="Filter by suggestions" className="flex gap-2 flex-wrap">
          {tabs.map((t) => (
            <Button key={t.key} size="sm" variant={view === t.key ? "default" : "outline"} onClick={() => setView(t.key)} aria-pressed={view === t.key}>
              {t.label} <span className="ml-1.5 text-xs opacity-70">{t.count}</span>
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {visible.map((product) => {
          const mine = byProduct.get(product.id) ?? []
          const isOpen = open === product.id
          const q = (query[product.id] ?? "").trim().toLowerCase()
          const taken = new Set(mine.map((p) => p.relatedId))
          const suggestions = q
            ? products.filter((p) => p.id !== product.id && !taken.has(p.id) && p.name.toLowerCase().includes(q)).slice(0, 6)
            : []
          const chosen = picked[product.id]

          return (
            <div key={product.id} className="rounded-lg border bg-white">
              <div className="flex items-center gap-3 px-4 py-3">
                <Thumb src={product.image} name={product.name} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{product.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {mine.length === 0 && <span className="text-xs text-muted-foreground">No suggestions yet</span>}
                    {mine.map((pair, i) => (
                      <Badge key={pair.id} variant="secondary" className="gap-1.5 pr-1 font-normal">
                        <span className="text-[10px] font-bold text-bindu-orange">{i + 1}</span>
                        <span className="max-w-[140px] truncate">{pair.related.name}</span>
                        <button
                          onClick={() => removePair(pair)}
                          disabled={busy === pair.id}
                          className="rounded-full p-0.5 text-muted-foreground hover:text-bindu-error disabled:opacity-40"
                          aria-label={`Remove ${pair.related.name}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setOpen(isOpen ? null : product.id)} aria-expanded={isOpen} aria-label={isOpen ? "Close" : "Add suggestion"}>
                  {isOpen ? <ChevronUp className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </Button>
              </div>

              {isOpen && (
                <div className="border-t bg-muted/30 px-4 py-3">
                  <div className="flex flex-wrap items-start gap-2">
                    <div className="relative min-w-[220px] flex-1">
                      <Input
                        value={query[product.id] ?? ""}
                        onChange={(e) => {
                          setQuery((s) => ({ ...s, [product.id]: e.target.value }))
                          setPicked((s) => ({ ...s, [product.id]: null }))
                        }}
                        placeholder="Search a product to suggest…"
                        className="bg-white"
                      />
                      {q && !chosen && (
                        <div className="absolute z-10 mt-1 w-full max-h-52 overflow-y-auto rounded-md border bg-white shadow-md divide-y">
                          {suggestions.length === 0 ? (
                            <p className="px-3 py-2 text-xs text-muted-foreground">No matches.</p>
                          ) : (
                            suggestions.map((s) => (
                              <button
                                key={s.id}
                                onClick={() => {
                                  setPicked((p) => ({ ...p, [product.id]: s }))
                                  setQuery((p) => ({ ...p, [product.id]: s.name }))
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-muted"
                              >
                                <Thumb src={s.image} name={s.name} size={28} />
                                <span className="text-sm">{s.name}</span>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      Position
                      <Input
                        type="number"
                        min={1}
                        value={position[product.id] ?? ""}
                        onChange={(e) => setPosition((s) => ({ ...s, [product.id]: e.target.value }))}
                        placeholder={String(mine.length + 1)}
                        className="w-20 bg-white"
                      />
                    </label>
                    <Button onClick={() => addPair(product.id)} disabled={!chosen || busy === product.id} className="gap-1.5">
                      <Plus className="h-4 w-4" /> Add
                    </Button>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Position 1 is shown first. Adding a product that is already suggested updates its position.
                  </p>
                </div>
              )}
            </div>
          )
        })}

        {visible.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">No products found.</p>}
      </div>
    </div>
  )
}
