"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Plus, Trash2, Search, Loader2, Package, Check, X } from "lucide-react"
import { toast } from "sonner"

type LineItem = {
  id?: string
  productId: string
  variantId: string
  productName: string
  size: string
  color: string
  price: number
  quantity: number
  image?: string
}

const inputClass =
  "rounded-lg border border-bindu-border-grey bg-white px-2.5 text-xs text-bindu-navy focus:outline-none focus:ring-1 focus:ring-bindu-orange"

export default function OrderItemsEditorModal({
  order,
  isOpen,
  onClose,
  onSaved,
}: {
  order: any
  isOpen: boolean
  onClose: () => void
  onSaved: (updatedOrder: any) => void
}) {
  const [items, setItems] = useState<LineItem[]>([])
  const [shippingCharge, setShippingCharge] = useState<number>(0)
  const [discount, setDiscount] = useState<number>(0)
  const [note, setNote] = useState<string>("")
  const [saving, setSaving] = useState(false)

  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null)
  const [selectedVariantId, setSelectedVariantId] = useState<string>("")
  const [addQty, setAddQty] = useState(1)
  const [productVariantsMap, setProductVariantsMap] = useState<Record<string, any[]>>({})

  useEffect(() => {
    if (!order || !isOpen) return
    setShippingCharge(Number(order.shippingCharge || 0))
    setDiscount(Number(order.discount || 0))
    setNote("")
    setSearchQuery("")
    setSelectedProduct(null)

    const initialItems: LineItem[] = (order.items || []).map((it: any) => ({
      id: it.id,
      productId: it.productId,
      variantId: it.variantId,
      productName: it.productName,
      size: it.size || "Standard",
      color: it.color || "Default",
      price: Number(it.price),
      quantity: Number(it.quantity),
      image: it.product?.images?.[0]?.url || "",
    }))
    setItems(initialItems)

    Array.from(new Set(initialItems.map((i) => i.productId))).forEach((pId) => {
      fetch(`/api/admin/products/${pId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data?.variants) setProductVariantsMap((prev) => ({ ...prev, [pId]: data.variants }))
        })
        .catch(() => {})
    })
  }, [order, isOpen])

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([])
      return
    }
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(`/api/admin/products?search=${encodeURIComponent(searchQuery)}`)
        if (res.ok) {
          const data = await res.json()
          setSearchResults(Array.isArray(data) ? data : [])
        }
      } catch {
        setSearchResults([])
      } finally {
        setSearching(false)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const grandTotal = Math.max(0, subtotal + Number(shippingCharge) - Number(discount))

  const handleVariantChange = (itemIndex: number, newVariantId: string) => {
    const item = items[itemIndex]
    const newVariant = (productVariantsMap[item.productId] || []).find((v) => v.id === newVariantId)
    if (!newVariant) return
    const updated = [...items]
    updated[itemIndex] = {
      ...item,
      variantId: newVariant.id,
      size: newVariant.size || "Standard",
      color: newVariant.color || "Default",
      price: Number(newVariant.price) || item.price,
    }
    setItems(updated)
  }

  const handlePriceChange = (itemIndex: number, newPrice: number) => {
    const updated = [...items]
    updated[itemIndex] = { ...updated[itemIndex], price: Math.max(0, newPrice) }
    setItems(updated)
  }

  const handleQtyChange = (itemIndex: number, newQty: number) => {
    if (newQty < 1) return
    const updated = [...items]
    updated[itemIndex] = { ...updated[itemIndex], quantity: newQty }
    setItems(updated)
  }

  const handleRemoveItem = (itemIndex: number) => {
    if (items.length <= 1) {
      toast.error("Order must contain at least 1 item.")
      return
    }
    setItems(items.filter((_, idx) => idx !== itemIndex))
  }

  const handleAddProduct = () => {
    if (!selectedProduct || !selectedVariantId) {
      toast.error("Please select a variant (size/color).")
      return
    }
    const variant = (selectedProduct.variants || []).find((v: any) => v.id === selectedVariantId)
    if (!variant) return

    setItems([
      ...items,
      {
        productId: selectedProduct.id,
        variantId: variant.id,
        productName: selectedProduct.name,
        size: variant.size || "Standard",
        color: variant.color || "Default",
        price: Number(variant.price) || Number(selectedProduct.price),
        quantity: addQty,
        image: selectedProduct.images?.[0]?.url || "",
      },
    ])
    setProductVariantsMap((prev) => ({ ...prev, [selectedProduct.id]: selectedProduct.variants }))
    toast.success(`Added "${selectedProduct.name}" to order`)
    setSelectedProduct(null)
    setSelectedVariantId("")
    setSearchQuery("")
    setAddQty(1)
  }

  const handleSave = async () => {
    if (items.length === 0) {
      toast.error("Order cannot be empty.")
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/items`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, shippingCharge, discount, note: note.trim() || undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to update order items")
      toast.success("Order items and totals updated")
      onSaved(data)
      onClose()
    } catch (e: any) {
      toast.error(e.message || "Failed to save item modifications")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl w-[94vw] max-h-[90vh] overflow-hidden flex flex-col p-0 rounded-2xl bg-white border border-bindu-border-grey shadow-2xl gap-0">
        <DialogHeader className="px-6 py-4 border-b border-bindu-border-grey bg-bindu-light-grey shrink-0">
          <DialogTitle className="text-base font-bold text-bindu-navy flex items-center gap-2">
            <Package className="w-4 h-4 text-bindu-orange" />
            <span>Edit order items &amp; variants</span>
          </DialogTitle>
          <p className="text-xs text-bindu-text-muted mt-0.5">
            Order <span className="font-mono font-bold text-bindu-navy">{order?.orderNumber}</span> · stock adjusts automatically
          </p>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-bindu-navy">Ordered items ({items.length})</h3>
              <span className="text-[11px] text-bindu-text-muted">Change variant, price or quantity</span>
            </div>

            {items.map((item, idx) => {
              const variants = productVariantsMap[item.productId] || []
              return (
                <div key={`${item.variantId}-${idx}`} className="p-4 bg-bindu-light-grey rounded-2xl border border-bindu-border-grey space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.image} alt={item.productName} className="w-11 h-11 rounded-xl object-cover bg-white border border-bindu-border-grey shrink-0" />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-bindu-border-grey flex items-center justify-center text-bindu-text-muted shrink-0">
                          <Package className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-bindu-navy text-xs truncate">{item.productName}</p>
                        <p className="text-[11px] text-bindu-text-muted font-mono mt-0.5">
                          {item.size} / {item.color}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1.5 rounded-lg text-bindu-text-muted hover:text-bindu-red hover:bg-bindu-red/10 transition-colors shrink-0"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2.5 border-t border-bindu-border-grey items-end text-xs">
                    <div className="sm:col-span-6">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-bindu-text-muted block mb-1">Variant</label>
                      {variants.length > 0 ? (
                        <select
                          value={item.variantId}
                          onChange={(e) => handleVariantChange(idx, e.target.value)}
                          className={`${inputClass} w-full h-8 font-semibold cursor-pointer`}
                        >
                          {variants.map((v: any) => (
                            <option key={v.id} value={v.id}>
                              {v.size || "Standard"} / {v.color || "Default"} (stock {v.stock})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="h-8 px-2.5 flex items-center rounded-lg border border-bindu-border-grey bg-white text-[11px] text-bindu-text-muted">
                          {item.size} · {item.color}
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-3">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-bindu-text-muted block mb-1">Unit price (৳)</label>
                      <input
                        type="number"
                        min={0}
                        value={item.price}
                        onChange={(e) => handlePriceChange(idx, Number(e.target.value))}
                        className={`${inputClass} w-full h-8 font-mono font-bold`}
                      />
                    </div>

                    <div className="sm:col-span-3 flex items-center justify-between gap-2">
                      <div>
                        <label className="text-[10px] font-bold uppercase tracking-wider text-bindu-text-muted block mb-1">Qty</label>
                        <div className="flex items-center border border-bindu-border-grey rounded-lg bg-white overflow-hidden h-8">
                          <button type="button" onClick={() => handleQtyChange(idx, item.quantity - 1)} className="px-2 text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey font-bold">−</button>
                          <span className="px-2 font-mono font-bold text-bindu-navy text-xs">{item.quantity}</span>
                          <button type="button" onClick={() => handleQtyChange(idx, item.quantity + 1)} className="px-2 text-bindu-text-muted hover:text-bindu-navy hover:bg-bindu-light-grey font-bold">+</button>
                        </div>
                      </div>
                      <div className="text-right flex-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-bindu-text-muted block mb-1">Total</label>
                        <p className="font-mono font-bold text-bindu-navy text-xs h-8 flex items-center justify-end">
                          ৳{(item.price * item.quantity).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="bg-bindu-orange/5 rounded-2xl p-4 border border-bindu-orange/30 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-bindu-navy flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-bindu-orange" /> Add or swap a product from the catalog
            </h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-bindu-text-muted pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by name…"
                className={`${inputClass} w-full h-9 pl-8 pr-3`}
              />
              {searching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 animate-spin text-bindu-text-muted" />}
            </div>

            {searchResults.length > 0 && !selectedProduct && (
              <div className="max-h-48 overflow-y-auto divide-y divide-bindu-border-grey bg-white border border-bindu-border-grey rounded-xl shadow-md">
                {searchResults.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      setSelectedProduct(p)
                      setSelectedVariantId(p.variants?.[0]?.id || "")
                      setSearchResults([])
                    }}
                    className="flex items-center justify-between p-2.5 hover:bg-bindu-light-grey cursor-pointer text-xs transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.images?.[0]?.url || "/placeholder.svg"} alt="" className="w-8 h-8 rounded-md object-cover bg-bindu-light-grey border border-bindu-border-grey shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-bindu-navy truncate">{p.name}</p>
                        <p className="text-[10px] text-bindu-text-muted">
                          {p.category?.name || "Uncategorized"} · {p.variants?.length || 0} variants
                          {!p.isActive && " · inactive"}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-bold text-bindu-navy shrink-0">৳{Number(p.price).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}

            {selectedProduct && (
              <div className="bg-white rounded-xl p-3 border border-bindu-orange/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-bindu-navy truncate">{selectedProduct.name}</p>
                  <select
                    value={selectedVariantId}
                    onChange={(e) => setSelectedVariantId(e.target.value)}
                    className={`${inputClass} mt-1 h-7 font-semibold`}
                  >
                    {(selectedProduct.variants || []).map((v: any) => (
                      <option key={v.id} value={v.id}>
                        {v.size || "OS"} · {v.color || "Default"} (stock {v.stock})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-bindu-text-muted">Qty</span>
                  <input
                    type="number"
                    min={1}
                    value={addQty}
                    onChange={(e) => setAddQty(Math.max(1, parseInt(e.target.value) || 1))}
                    className={`${inputClass} w-14 h-7 font-mono font-bold text-center`}
                  />
                  <Button size="sm" onClick={handleAddProduct} className="h-7 text-xs bg-bindu-orange hover:bg-bindu-navy text-white font-bold">
                    Add to order
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelectedProduct(null)} className="h-7 w-7 p-0 text-bindu-text-muted">
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-bindu-border-grey text-xs">
            <div>
              <label className="font-bold uppercase text-[10px] tracking-wider text-bindu-text-muted block mb-1">Reason / note</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Customer called to change the size and add an item…"
                rows={3}
                className={`${inputClass} w-full p-2.5 bg-bindu-light-grey`}
              />
            </div>
            <div className="bg-bindu-light-grey rounded-xl p-3.5 border border-bindu-border-grey space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-bindu-text-muted font-medium">Items subtotal</span>
                <span className="font-mono font-bold text-bindu-navy">৳{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-bindu-text-muted font-medium">Shipping</span>
                <input type="number" value={shippingCharge} onChange={(e) => setShippingCharge(Number(e.target.value))} className={`${inputClass} w-24 h-7 text-right font-mono font-bold`} />
              </div>
              <div className="flex items-center justify-between text-bindu-success font-medium">
                <span>Discount</span>
                <input type="number" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} className={`${inputClass} w-24 h-7 text-right font-mono font-bold`} />
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-bindu-border-grey font-bold text-sm">
                <span className="text-bindu-navy">New total</span>
                <span className="font-mono text-base text-bindu-navy">৳{grandTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="px-6 py-3.5 border-t border-bindu-border-grey bg-bindu-light-grey flex items-center justify-between gap-3 shrink-0">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={saving} className="text-xs">Cancel</Button>
          <Button size="sm" onClick={handleSave} disabled={saving} className="h-9 px-5 text-xs bg-bindu-navy hover:bg-bindu-orange text-white font-bold gap-1.5">
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Applying…</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Save item changes</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
