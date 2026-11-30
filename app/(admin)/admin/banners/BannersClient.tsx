"use client"

import { useState } from "react"
import { Pencil, PlusCircle, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ImageUploadInput } from "@/components/admin/ImageUploadInput"

export type BannerRow = {
  id: string
  title: string | null
  image: string
  link: string | null
  isActive: boolean
  sortOrder: number
}

const emptyForm = () => ({ title: "", image: "", link: "", isActive: true, sortOrder: 0 })

async function readError(res: Response, fallback: string) {
  try {
    return (await res.json()).error || fallback
  } catch {
    return fallback
  }
}

export default function BannersClient({ data }: { data: BannerRow[] }) {
  const [banners, setBanners] = useState(data)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<BannerRow | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<BannerRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  function openCreate() {
    setEditing(null)
    setForm({ ...emptyForm(), sortOrder: banners.length })
    setOpen(true)
  }

  function openEdit(b: BannerRow) {
    setEditing(b)
    setForm({ title: b.title || "", image: b.image, link: b.link || "", isActive: b.isActive, sortOrder: b.sortOrder })
    setOpen(true)
  }

  async function handleSave() {
    if (!form.image) {
      toast.error("An image is required.")
      return
    }
    setSaving(true)
    try {
      const res = await fetch(editing ? `/api/admin/banners/${editing.id}` : "/api/admin/banners", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error(await readError(res, "Failed to save the banner"))
      const saved = await res.json()
      const row: BannerRow = {
        id: saved.id,
        title: saved.title,
        image: saved.image,
        link: saved.link,
        isActive: saved.isActive,
        sortOrder: saved.sortOrder,
      }
      setBanners((prev) =>
        (editing ? prev.map((b) => (b.id === row.id ? row : b)) : [...prev, row]).sort((a, b) => a.sortOrder - b.sortOrder)
      )
      toast.success(editing ? "Banner updated." : "Banner created.")
      setOpen(false)
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(b: BannerRow) {
    const next = !b.isActive
    setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, isActive: next } : x)))
    try {
      const res = await fetch(`/api/admin/banners/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: next }),
      })
      if (!res.ok) throw new Error()
    } catch {
      setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, isActive: b.isActive } : x)))
      toast.error("Could not change the banner status.")
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/banners/${deleteTarget.id}`, { method: "DELETE" })
      if (!res.ok) throw new Error(await readError(res, "Failed to delete the banner"))
      setBanners((prev) => prev.filter((b) => b.id !== deleteTarget.id))
      toast.success("Banner deleted.")
      setDeleteTarget(null)
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate} className="gap-2">
          <PlusCircle className="h-4 w-4" /> New banner
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Banner</TableHead>
                <TableHead>Link</TableHead>
                <TableHead>Sort</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {banners.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    No banners yet.
                  </TableCell>
                </TableRow>
              )}
              {banners.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={b.image} alt={b.title || "Banner"} className="h-10 w-16 rounded object-cover border" />
                      <span className="font-medium">{b.title || <span className="text-muted-foreground italic">Untitled</span>}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{b.link || "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{b.sortOrder}</TableCell>
                  <TableCell>
                    <Switch checked={b.isActive} onCheckedChange={() => toggleActive(b)} aria-label={`Toggle ${b.title || "banner"}`} />
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(b)} aria-label="Edit banner">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(b)} aria-label="Delete banner">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={(v) => { if (!saving) setOpen(v) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit banner" : "New banner"}</DialogTitle>
            <DialogDescription>Use a wide, high-resolution image (at least 1920px across).</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Image *</label>
              <ImageUploadInput value={form.image} onChange={(url) => setForm({ ...form, image: url })} placeholder="Click or drag to upload a banner image" />
            </div>
            <div className="space-y-1">
              <label htmlFor="banner-title" className="text-sm font-medium">Title</label>
              <Input id="banner-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Winter Collection 26/27" />
            </div>
            <div className="space-y-1">
              <label htmlFor="banner-link" className="text-sm font-medium">Link</label>
              <Input id="banner-link" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="/winter" />
            </div>
            <div className="space-y-1">
              <label htmlFor="banner-sort" className="text-sm font-medium">Sort order</label>
              <Input id="banner-sort" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })} />
            </div>
            <div className="flex items-center gap-2">
              <Switch id="banner-active" checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
              <label htmlFor="banner-active" className="text-sm">Active</label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Saving…" : editing ? "Update banner" : "Create banner"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(v) => { if (!deleting && !v) setDeleteTarget(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this banner?</DialogTitle>
            <DialogDescription>{deleteTarget?.title || "This banner"} will be permanently removed.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>{deleting ? "Deleting…" : "Delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
