"use client"

import { useState } from "react"
import { Ruler, X } from "lucide-react"

/** Opens the product's own size chart image in a lightbox. */
export default function SizeChartImageButton({ src, name }: { src: string; name: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-bindu-navy hover:text-bindu-orange transition-colors"
      >
        <Ruler className="w-4 h-4" /> View size chart
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${name} size chart`}
          onClick={() => setOpen(false)}
        >
          <div className="relative max-h-full max-w-2xl bg-white p-2" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close size chart"
              className="absolute -top-3 -right-3 h-8 w-8 rounded-full bg-bindu-navy text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`${name} size chart`} className="max-h-[85vh] w-auto object-contain" />
          </div>
        </div>
      )}
    </>
  )
}
