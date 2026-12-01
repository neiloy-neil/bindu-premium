"use client"

import { useState, useRef } from "react"
import Image from "next/image"
import { toast } from "sonner"
import {
  Plus, Edit3, Trash2, Eye, Check, X, Sparkles, Move,
  Layers, Tag, Percent, ArrowUpRight, Image as ImageIcon
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"

export type LookItem = {
  id: string
  name: string
  category: string
  price: number
  fabric: string
  image: string
  pinX: number
  pinY: number
  sizes: string[]
  available: boolean
}

export type EditorialLook = {
  id: string
  title: string
  subtitle: string
  capsule: string
  bundleDiscountPct: number
  isActive: boolean
  image: string
  description: string
  items: LookItem[]
}

type CatalogProduct = {
  id: string
  name: string
  slug: string
  price: number
  image: string
  category: string
  sizes: string[]
}

export function LookbookAdminClient({
  initialLooks,
  catalogProducts,
}: {
  initialLooks: EditorialLook[]
  catalogProducts: CatalogProduct[]
}) {
  const [looks, setLooks] = useState<EditorialLook[]>(initialLooks)
  const [isSaving, setIsSaving] = useState(false)
  const [editingLook, setEditingLook] = useState<EditorialLook | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedPinIndex, setSelectedPinIndex] = useState<number | null>(null)
  const [productSearch, setProductSearch] = useState("")

  const imageCanvasRef = useRef<HTMLDivElement>(null)

  const handleOpenCreate = () => {
    const newLook: EditorialLook = {
      id: `look-${Date.now()}`,
      title: "",
      subtitle: "",
      capsule: "Heritage Capsule",
      bundleDiscountPct: 10,
      isActive: true,
      image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?q=80&w=1600&auto=format&fit=crop",
      description: "",
      items: [],
    }
    setEditingLook(newLook)
    setSelectedPinIndex(null)
    setIsDialogOpen(true)
  }

  const handleOpenEdit = (look: EditorialLook) => {
    setEditingLook(JSON.parse(JSON.stringify(look)))
    setSelectedPinIndex(look.items.length > 0 ? 0 : null)
    setIsDialogOpen(true)
  }

  const handleDeleteLook = (id: string) => {
    if (!confirm("Are you sure you want to delete this lookbook campaign?")) return
    const updated = looks.filter((l) => l.id !== id)
    setLooks(updated)
    persistLooks(updated)
  }

  const handleToggleActive = (id: string) => {
    const updated = looks.map((l) => (l.id === id ? { ...l, isActive: !l.isActive } : l))
    setLooks(updated)
    persistLooks(updated)
  }

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editingLook || !imageCanvasRef.current) return
    const rect = imageCanvasRef.current.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const clickY = e.clientY - rect.top
    const xPct = Math.round(Math.max(5, Math.min(95, (clickX / rect.width) * 100)))
    const yPct = Math.round(Math.max(5, Math.min(95, (clickY / rect.height) * 100)))

    if (selectedPinIndex !== null && editingLook.items[selectedPinIndex]) {
      // Reposition selected pin
      const updatedItems = [...editingLook.items]
      updatedItems[selectedPinIndex] = {
        ...updatedItems[selectedPinIndex],
        pinX: xPct,
        pinY: yPct,
      }
      setEditingLook({ ...editingLook, items: updatedItems })
      toast.info(`Repositioned Pin #${selectedPinIndex + 1} to (${xPct}%, ${yPct}%)`)
    } else {
      // Create new hotspot pin
      const newItem: LookItem = {
        id: `item-${Date.now()}`,
        name: "Selected Garment",
        category: "Apparel",
        price: 2500,
        fabric: "100% Premium Cotton",
        image: editingLook.image || "/placeholder.svg",
        pinX: xPct,
        pinY: yPct,
        sizes: ["S", "M", "L", "XL"],
        available: true,
      }
      const updatedItems = [...editingLook.items, newItem]
      setEditingLook({ ...editingLook, items: updatedItems })
      setSelectedPinIndex(updatedItems.length - 1)
      toast.success(`Dropped Pin #${updatedItems.length} at (${xPct}%, ${yPct}%)`)
    }
  }

  const handleLinkProduct = (prod: CatalogProduct) => {
    if (!editingLook || selectedPinIndex === null) return
    const updatedItems = [...editingLook.items]
    updatedItems[selectedPinIndex] = {
      ...updatedItems[selectedPinIndex],
      name: prod.name,
      category: prod.category,
      price: prod.price,
      image: prod.image,
      sizes: prod.sizes.length > 0 ? prod.sizes : ["S", "M", "L", "XL"],
    }
    setEditingLook({ ...editingLook, items: updatedItems })
    toast.success(`Linked "${prod.name}" to Pin #${selectedPinIndex + 1}`)
  }

  const handleSaveLook = () => {
    if (!editingLook) return
    if (!editingLook.title.trim()) {
      toast.error("Please provide a Look Title")
      return
    }
    if (!editingLook.image.trim()) {
      toast.error("Please provide an Image URL")
      return
    }

    const index = looks.findIndex((l) => l.id === editingLook.id)
    let updated: EditorialLook[]
    if (index >= 0) {
      updated = [...looks]
      updated[index] = editingLook
    } else {
      updated = [editingLook, ...looks]
    }

    setLooks(updated)
    setIsDialogOpen(false)
    persistLooks(updated)
  }

  const persistLooks = async (data: EditorialLook[]) => {
    setIsSaving(true)
    try {
      const res = await fetch("/api/admin/lookbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ looks: data }),
      })
      if (res.ok) {
        toast.success("Lookbook campaigns updated successfully")
      } else {
        toast.error("Failed to save changes to database")
      }
    } catch {
      toast.error("Error saving lookbook")
    } finally {
      setIsSaving(false)
    }
  }

  const filteredCatalog = catalogProducts.filter((p) =>
    p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    p.category.toLowerCase().includes(productSearch.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Top Banner & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-5 rounded-lg shadow-xs">
        <div>
          <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-600" />
            Curated Editorial Capsule Campaigns ({looks.length})
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            Pins plotted on high-resolution campaign photography enable 1-tap item buying and 10% outfit bundle discounts.
          </p>
        </div>
        <Button onClick={handleOpenCreate} className="bg-neutral-900 text-white hover:bg-neutral-800 gap-2 shrink-0 text-xs uppercase tracking-wider font-bold">
          <Plus className="w-4 h-4" /> Create New Look
        </Button>
      </div>

      {/* Looks Grid / Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {looks.map((look) => {
          const totalOutfitPrice = look.items.reduce((s, i) => s + i.price, 0)
          const bundleDiscount = Math.round((totalOutfitPrice * (look.bundleDiscountPct || 10)) / 100)
          const bundledPrice = totalOutfitPrice - bundleDiscount

          return (
            <Card key={look.id} className="overflow-hidden border border-neutral-200 dark:border-neutral-800 flex flex-col justify-between">
              <div>
                <div className="relative aspect-[4/3] w-full bg-neutral-100 dark:bg-neutral-950 overflow-hidden group">
                  <Image
                    src={look.image || "/placeholder.svg"}
                    alt={look.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-neutral-900/80 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1">
                    {look.capsule}
                  </div>
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${look.isActive ? "bg-emerald-500 text-white" : "bg-neutral-600 text-neutral-200"}`}>
                      {look.isActive ? "Active" : "Draft"}
                    </span>
                  </div>

                  {/* Render pins */}
                  {look.items.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      style={{ left: `${item.pinX}%`, top: `${item.pinY}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-neutral-900/90 text-amber-400 border border-amber-400/60 flex items-center justify-center text-[10px] font-bold shadow-lg"
                    >
                      {idx + 1}
                    </div>
                  ))}
                </div>

                <CardContent className="p-4 space-y-3">
                  <div>
                    <h3 className="font-heading font-bold text-base text-neutral-900 dark:text-neutral-100 line-clamp-1">{look.title}</h3>
                    <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">{look.subtitle}</p>
                  </div>

                  <div className="p-2.5 bg-neutral-50 dark:bg-neutral-900 rounded border border-neutral-100 dark:border-neutral-800 space-y-1 text-xs">
                    <div className="flex flex-wrap gap-2 justify-between text-neutral-600 dark:text-neutral-400">
                      <span>Hotspots Linked</span>
                      <span className="font-bold text-neutral-900 dark:text-neutral-100">{look.items.length} garments</span>
                    </div>
                    <div className="flex flex-wrap gap-2 justify-between text-neutral-600 dark:text-neutral-400">
                      <span>Bundle Price</span>
                      <span className="font-mono font-bold text-neutral-900 dark:text-neutral-100">
                        ৳{bundledPrice.toLocaleString()} <span className="text-[10px] text-amber-600">({look.bundleDiscountPct}% OFF)</span>
                      </span>
                    </div>
                  </div>
                </CardContent>
              </div>

              <div className="p-4 pt-0 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggleActive(look.id)}
                  className="text-xs text-neutral-600"
                >
                  {look.isActive ? "Set Inactive" : "Set Active"}
                </Button>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenEdit(look)}
                    className="text-xs text-neutral-700 dark:text-neutral-300 gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Look
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteLook(look.id)}
                    className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Editor Modal */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-[calc(100%-1rem)] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-600" />
              {editingLook?.id && looks.some((l) => l.id === editingLook.id) ? "Edit Editorial Look" : "Create New Lookbook Campaign"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Click anywhere on the campaign image canvas below to place or move interactive hotspot radar pins.
            </DialogDescription>
          </DialogHeader>

          {editingLook && (
            <div className="space-y-6 pt-2">
              {/* Top metadata fields */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-neutral-600">Look Title *</label>
                  <Input
                    value={editingLook.title}
                    onChange={(e) => setEditingLook({ ...editingLook, title: e.target.value })}
                    placeholder="e.g., The Royal Midnight Ensemble"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-neutral-600">Capsule Tag</label>
                  <Input
                    value={editingLook.capsule}
                    onChange={(e) => setEditingLook({ ...editingLook, capsule: e.target.value })}
                    placeholder="e.g., Heritage Capsule / Urban Drops"
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-neutral-600">Subtitle</label>
                  <Input
                    value={editingLook.subtitle}
                    onChange={(e) => setEditingLook({ ...editingLook, subtitle: e.target.value })}
                    placeholder="e.g., Signature Navy Jacquard with Crisp White Pyjama"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-neutral-600">Bundle Discount (%)</label>
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    value={editingLook.bundleDiscountPct}
                    onChange={(e) => setEditingLook({ ...editingLook, bundleDiscountPct: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-1.5 md:col-span-3">
                  <label className="text-xs font-bold uppercase tracking-wider text-neutral-600">Campaign Image URL *</label>
                  <Input
                    value={editingLook.image}
                    onChange={(e) => setEditingLook({ ...editingLook, image: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                  />
                </div>
              </div>

              {/* Visual Canvas & Pin Inspector */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Visual Canvas (7 cols) */}
                <div className="lg:col-span-7 space-y-2">
                  <div className="flex flex-wrap gap-2 justify-between items-center text-xs font-bold text-neutral-700 dark:text-neutral-300 uppercase tracking-wider">
                    <span>Campaign Interactive Canvas</span>
                    <span className="text-[11px] text-amber-600 font-normal normal-case">
                      {selectedPinIndex !== null ? `Repositioning Pin #${selectedPinIndex + 1} · Click photo` : "Click photo to drop a new pin"}
                    </span>
                  </div>

                  <div
                    ref={imageCanvasRef}
                    onClick={handleCanvasClick}
                    className="relative aspect-[4/5] w-full bg-neutral-900 rounded-lg overflow-hidden cursor-crosshair select-none border-2 border-neutral-300 dark:border-neutral-700 shadow-inner group"
                  >
                    {editingLook.image ? (
                      <Image
                        src={editingLook.image}
                        alt="Canvas"
                        fill
                        sizes="(max-width: 1024px) 100vw, 60vw"
                        className="object-cover pointer-events-none"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-neutral-400 text-xs">
                        <ImageIcon className="w-8 h-8 mb-2" /> Enter an image URL above to preview canvas
                      </div>
                    )}

                    {/* Render existing pins */}
                    {editingLook.items.map((item, idx) => {
                      const isSelected = selectedPinIndex === idx

                      return (
                        <div
                          key={item.id || idx}
                          style={{ left: `${item.pinX}%`, top: `${item.pinY}%` }}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedPinIndex(idx)
                          }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs cursor-pointer transition-all shadow-xl z-20 ${
                            isSelected
                              ? "bg-amber-500 text-neutral-950 ring-4 ring-amber-300 scale-125"
                              : "bg-neutral-950/90 text-white border-2 border-white/80 hover:scale-110"
                          }`}
                        >
                          {idx + 1}
                        </div>
                      )
                    })}
                  </div>
                  <p className="text-[11px] text-neutral-400 text-center">
                    Pins coordinates are saved as precise percentage offsets (X%, Y%) for full responsive fidelity.
                  </p>
                </div>

                {/* Pin & Product Inspector (5 cols) */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="flex flex-wrap gap-2 justify-between items-center">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                      Hotspots ({editingLook.items.length})
                    </h4>
                    {selectedPinIndex !== null && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const updated = editingLook.items.filter((_, i) => i !== selectedPinIndex)
                          setEditingLook({ ...editingLook, items: updated })
                          setSelectedPinIndex(updated.length > 0 ? 0 : null)
                        }}
                        className="text-xs text-red-600 hover:bg-red-50 p-1 h-auto"
                      >
                        Remove Pin
                      </Button>
                    )}
                  </div>

                  {/* Hotspots Pin Selector Tabs */}
                  <div className="flex flex-wrap gap-2">
                    {editingLook.items.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedPinIndex(idx)}
                        className={`text-xs px-3 py-1.5 rounded border transition-all ${
                          selectedPinIndex === idx
                            ? "bg-neutral-900 text-white border-neutral-900 font-bold"
                            : "bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border-neutral-200"
                        }`}
                      >
                        Pin #{idx + 1}: {item.name.slice(0, 14)}...
                      </button>
                    ))}
                  </div>

                  {selectedPinIndex !== null && editingLook.items[selectedPinIndex] && (
                    <div className="p-4 bg-neutral-50 dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800 space-y-3">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Garment Name</label>
                        <Input
                          value={editingLook.items[selectedPinIndex].name}
                          onChange={(e) => {
                            const updated = [...editingLook.items]
                            updated[selectedPinIndex].name = e.target.value
                            setEditingLook({ ...editingLook, items: updated })
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Category</label>
                          <Input
                            value={editingLook.items[selectedPinIndex].category}
                            onChange={(e) => {
                              const updated = [...editingLook.items]
                              updated[selectedPinIndex].category = e.target.value
                              setEditingLook({ ...editingLook, items: updated })
                            }}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Price (৳)</label>
                          <Input
                            type="number"
                            value={editingLook.items[selectedPinIndex].price}
                            onChange={(e) => {
                              const updated = [...editingLook.items]
                              updated[selectedPinIndex].price = Number(e.target.value) || 0
                              setEditingLook({ ...editingLook, items: updated })
                            }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">Fabric Specification</label>
                        <Input
                          value={editingLook.items[selectedPinIndex].fabric}
                          onChange={(e) => {
                            const updated = [...editingLook.items]
                            updated[selectedPinIndex].fabric = e.target.value
                            setEditingLook({ ...editingLook, items: updated })
                          }}
                          placeholder="e.g. 100% Combed Jacquard Cotton"
                        />
                      </div>

                      {/* Link with Catalog Product */}
                      <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                          Link to Catalog Product
                        </label>
                        <Input
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder="Search products by title..."
                          className="text-xs"
                        />
                        <div className="max-h-36 overflow-y-auto space-y-1 border border-neutral-200 dark:border-neutral-800 p-1 rounded bg-white dark:bg-neutral-950">
                          {filteredCatalog.slice(0, 5).map((prod) => (
                            <button
                              key={prod.id}
                              type="button"
                              onClick={() => handleLinkProduct(prod)}
                              className="w-full text-left p-1.5 text-xs hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded flex flex-wrap gap-2 justify-between items-center"
                            >
                              <span className="font-medium truncate">{prod.name}</span>
                              <span className="font-mono text-neutral-500 shrink-0">৳{prod.price}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              </div>

              {/* Modal Footer */}
              <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-neutral-200 dark:border-neutral-800">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveLook} className="bg-neutral-900 text-white hover:bg-neutral-800 gap-2">
                  <Check className="w-4 h-4" /> Save Lookbook Campaign
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
