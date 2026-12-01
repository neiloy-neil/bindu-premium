"use client"

import { useState } from "react"
import { Ruler } from "lucide-react"

const sizeCharts = {
  tops: [
    { size: "S", chest: "38", length: "27", shoulder: "17" },
    { size: "M", chest: "40", length: "28", shoulder: "17.5" },
    { size: "L", chest: "42", length: "29", shoulder: "18" },
    { size: "XL", chest: "44", length: "30", shoulder: "18.5" },
    { size: "XXL", chest: "46", length: "31", shoulder: "19" }
  ],
  bottoms: [
    { size: "30", waist: "30", inseam: "30", hip: "38" },
    { size: "32", waist: "32", inseam: "30", hip: "40" },
    { size: "34", waist: "34", inseam: "32", hip: "42" },
    { size: "36", waist: "36", inseam: "32", hip: "44" },
    { size: "38", waist: "38", inseam: "32", hip: "46" }
  ]
}


export default function SizeGuideTables() {
  const [unit, setUnit] = useState<"in" | "cm">("in")
  const conv = (v: string) => (unit === "in" ? v : String(Math.round(parseFloat(v) * 2.54 * 10) / 10))
  const u = unit

  return (
    <>
      <div className="flex justify-end">
        <div className="inline-flex border border-bindu-border-grey bg-white" role="group" aria-label="Measurement unit">
          {(["in", "cm"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setUnit(k)}
              aria-pressed={unit === k}
              className={`px-5 py-2 text-xs font-bold uppercase tracking-widest transition-colors ${unit === k ? "bg-bindu-navy text-white" : "text-bindu-navy hover:bg-bindu-light-grey"}`}
            >
              {k === "in" ? "Inches" : "cm"}
            </button>
          ))}
        </div>
      </div>
        {/* Tops */}
        <div className="bg-white border border-bindu-border-grey p-8 md:p-12">
          <div className="flex items-center gap-4 mb-8">
            <Ruler className="w-6 h-6 text-bindu-orange" />
            <h2 className="text-2xl font-heading font-bold text-bindu-navy uppercase tracking-tight">
              Tops & Shirts
            </h2>
          </div>
          <p className="text-bindu-text-muted mb-8">
            Applies to T-Shirts, Polos, and Casual Shirts. For a relaxed fit, we recommend sizing up.
          </p>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-bindu-light-grey border-b border-bindu-border-grey">
                  <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-bindu-navy">Size</th>
                  <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-bindu-navy">Chest ({u})</th>
                  <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-bindu-navy">Length ({u})</th>
                  <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-bindu-navy">Shoulder ({u})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bindu-border-grey text-bindu-text-muted">
                {sizeCharts.tops.map((row) => (
                  <tr key={row.size} className="hover:bg-bindu-light-grey/50 transition-colors">
                    <td className="py-4 px-4 font-bold text-bindu-navy">{row.size}</td>
                    <td className="py-4 px-4">{conv(row.chest)}</td>
                    <td className="py-4 px-4">{conv(row.length)}</td>
                    <td className="py-4 px-4">{conv(row.shoulder)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottoms */}
        <div className="bg-white border border-bindu-border-grey p-8 md:p-12">
          <div className="flex items-center gap-4 mb-8">
            <Ruler className="w-6 h-6 text-bindu-orange" />
            <h2 className="text-2xl font-heading font-bold text-bindu-navy uppercase tracking-tight">
              Bottoms & Trousers
            </h2>
          </div>
          <p className="text-bindu-text-muted mb-8">
            Applies to Chinos, Denim, and Shorts.
          </p>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-bindu-light-grey border-b border-bindu-border-grey">
                  <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-bindu-navy">Size</th>
                  <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-bindu-navy">Waist ({u})</th>
                  <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-bindu-navy">Inseam ({u})</th>
                  <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-bindu-navy">Hip ({u})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bindu-border-grey text-bindu-text-muted">
                {sizeCharts.bottoms.map((row) => (
                  <tr key={row.size} className="hover:bg-bindu-light-grey/50 transition-colors">
                    <td className="py-4 px-4 font-bold text-bindu-navy">{row.size}</td>
                    <td className="py-4 px-4">{conv(row.waist)}</td>
                    <td className="py-4 px-4">{conv(row.inseam)}</td>
                    <td className="py-4 px-4">{conv(row.hip)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

    </>
  )
}
