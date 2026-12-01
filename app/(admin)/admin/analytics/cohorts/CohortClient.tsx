"use client"

import React, { useState, useEffect } from "react"
import {
  Users,
  TrendingUp,
  DollarSign,
  Download,
  MessageCircle,
  Sparkles,
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  Crown,
  AlertTriangle,
  ExternalLink,
  ChevronRight,
  X
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface CohortRow {
  cohortMonth: string
  cohortLabel: string
  size: number
  initialSpend: number
  retention: (number | null)[]
  cumulativeLTV: (number | null)[]
}

interface CustomerRow {
  id: string
  name: string
  email: string
  phone: string
  joined: string
  ltv: number
  orderCount: number
  avgOrderValue: number
  daysSinceLastOrder: number | null
  segment: "VIP Arc Gold" | "Loyal Member" | "At Risk" | "New Patron"
}

const SEGMENT_BADGES: Record<string, { bg: string; text: string; border: string }> = {
  "VIP Arc Gold": { bg: "bg-amber-400/20", text: "text-amber-900", border: "border-amber-400/40" },
  "Loyal Member": { bg: "bg-blue-50", text: "text-blue-800", border: "border-blue-200" },
  "At Risk": { bg: "bg-rose-50", text: "text-rose-800", border: "border-rose-200" },
  "New Patron": { bg: "bg-emerald-50", text: "text-emerald-800", border: "border-emerald-200" },
}

export default function CohortClient() {
  const [cohorts, setCohorts] = useState<CohortRow[]>([])
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [summary, setSummary] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  
  // Matrix Metric Mode
  const [matrixMetric, setMatrixMetric] = useState<"RETENTION" | "LTV">("RETENTION")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSegment, setSelectedSegment] = useState<string>("ALL")

  // WhatsApp Campaign Modal
  const [campaignModalOpen, setCampaignModalOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRow | null>(null)
  const [campaignNote, setCampaignNote] = useState(
    "As an esteemed Bindu Arc VIP, we invite you to an exclusive 24-hour private preview of our upcoming Festive Jacquard Drop before public launch."
  )

  useEffect(() => {
    fetch("/api/admin/analytics/cohorts?topN=200")
      .then((r) => r.json())
      .then((data) => {
        setCohorts(data.cohorts || [])
        setCustomers(data.rows || [])
        setSummary({
          totalLTV: data.totalLTV || 0,
          averageLTV: data.averageLTV || 0,
          segmentCounts: data.segmentCounts || {}
        })
        setIsLoading(false)
      })
      .catch(() => setIsLoading(false))
  }, [])

  // Filtered Customer Rows
  const filteredCustomers = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery)
    if (!matchesSearch) return false

    if (selectedSegment !== "ALL") return c.segment === selectedSegment
    return true
  })

  // Export Meta / Google Ads CSV
  const handleExportCSV = () => {
    const headers = ["Customer Name", "Email Address", "Phone Number", "Lifetime Value (BDT)", "Order Count", "Segment"]
    const rows = filteredCustomers.map((c) => [
      `"${c.name}"`,
      `"${c.email}"`,
      `"${c.phone}"`,
      c.ltv,
      c.orderCount,
      `"${c.segment}"`
    ])

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `bindu_vip_audiences_${selectedSegment.toLowerCase().replace(/\s+/g, "_")}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Open WhatsApp Modal for customer
  const handleOpenWhatsAppCampaign = (customer: CustomerRow) => {
    setSelectedCustomer(customer)
    setCampaignModalOpen(true)
  }

  // Get color for Retention Heatmap Cell
  const getRetentionBg = (val: number | null) => {
    if (val === null) return "bg-slate-50 text-slate-300"
    if (val >= 40) return "bg-emerald-600 text-white font-bold"
    if (val >= 30) return "bg-emerald-500/80 text-white font-bold"
    if (val >= 20) return "bg-amber-400/40 text-amber-950 font-bold"
    if (val >= 10) return "bg-amber-100 text-amber-900"
    return "bg-slate-100 text-slate-600"
  }

  return (
    <div className="space-y-8">
      
      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-bindu-border-grey p-5 rounded-lg shadow-sm">
          <div className="flex flex-wrap gap-2 items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest">Cumulative LTV (Top 200)</span>
            <DollarSign className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-bindu-navy">
            ৳{summary ? summary.totalLTV.toLocaleString() : "..."}
          </div>
          <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
            Average Spend: <strong className="text-slate-700">৳{summary ? summary.averageLTV.toLocaleString() : "..."}</strong>
          </p>
        </div>

        <div className="bg-white border border-bindu-border-grey p-5 rounded-lg shadow-sm">
          <div className="flex flex-wrap gap-2 items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest">VIP Arc Gold Members</span>
            <Crown className="w-4 h-4 text-amber-500" />
          </div>
          <div className="font-serif text-2xl font-bold text-amber-800">
            {summary ? summary.segmentCounts["VIP Arc Gold"] || 0 : "..."} Patrons
          </div>
          <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
            Avg LTV: <strong className="text-amber-800">৳38,500+ (4.2x frequency)</strong>
          </p>
        </div>

        <div className="bg-white border border-bindu-border-grey p-5 rounded-lg shadow-sm">
          <div className="flex flex-wrap gap-2 items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest">Loyal Repeat Buyers</span>
            <ShieldCheck className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-blue-900">
            {summary ? summary.segmentCounts["Loyal Member"] || 0 : "..."} Patrons
          </div>
          <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
            2-3 purchases • High conversion
          </p>
        </div>

        <div className="bg-white border border-bindu-border-grey p-5 rounded-lg shadow-sm">
          <div className="flex flex-wrap gap-2 items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest">At-Risk Churn (&gt;90d)</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-rose-700">
            {summary ? summary.segmentCounts["At Risk"] || 0 : "..."} Patrons
          </div>
          <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
            Ready for WhatsApp Win-Back Offer
          </p>
        </div>
      </div>

      {/* SECTION 1: COHORT RETENTION & CUMULATIVE LTV HEATMAP MATRIX */}
      <div className="bg-white border border-bindu-border-grey rounded-lg overflow-hidden shadow-sm">
        
        {/* Matrix Header & Toggle */}
        <div className="p-6 border-b border-bindu-border-grey flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-400/10 text-amber-900 text-[10px] font-bold uppercase tracking-widest rounded border border-amber-400/30 mb-1">
              <TrendingUp className="w-3 h-3 text-amber-600" />
              Cohort Matrix
            </div>
            <h2 className="font-serif text-xl font-bold text-bindu-navy">
              Customer Retention & Cumulative LTV Heatmap
            </h2>
            <p className="text-xs text-bindu-text-muted">
              Monthly acquisition cohorts tracked over 6+ billing cycles across Eid and festive seasons.
            </p>
          </div>

          {/* Metric Toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setMatrixMetric("RETENTION")}
              className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-all ${
                matrixMetric === "RETENTION"
                  ? "bg-bindu-navy text-white shadow"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Retention Rate (%)
            </button>
            <button
              onClick={() => setMatrixMetric("LTV")}
              className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-all ${
                matrixMetric === "LTV"
                  ? "bg-bindu-navy text-white shadow"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Cumulative LTV (৳)
            </button>
          </div>
        </div>

        {/* Heatmap Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] font-bold border-b border-bindu-border-grey">
              <tr>
                <th className="p-4 text-left">Acquisition Cohort</th>
                <th className="p-4">Size</th>
                <th className="p-4">Month 0</th>
                <th className="p-4">Month 1</th>
                <th className="p-4">Month 2</th>
                <th className="p-4">Month 3</th>
                <th className="p-4">Month 4</th>
                <th className="p-4">Month 5+</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cohorts.map((cohort, idx) => (
                <tr key={cohort.cohortMonth} className="hover:bg-slate-50/60 transition-colors">
                  <td className="p-4 text-left font-bold text-bindu-navy">
                    {cohort.cohortLabel}
                  </td>
                  <td className="p-4 font-mono font-bold text-slate-700">
                    {cohort.size} patrons
                  </td>

                  {/* Months 0 to 5 */}
                  {[0, 1, 2, 3, 4, 5].map((mIdx) => {
                    const retVal = cohort.retention[mIdx]
                    const ltvVal = cohort.cumulativeLTV[mIdx]

                    return (
                      <td
                        key={mIdx}
                        className={`p-4 transition-colors font-mono text-xs ${
                          matrixMetric === "RETENTION"
                            ? getRetentionBg(retVal)
                            : ltvVal !== null
                            ? "bg-amber-50/80 font-bold text-amber-950 border-l border-white"
                            : "bg-slate-50 text-slate-300"
                        }`}
                      >
                        {matrixMetric === "RETENTION" ? (
                          retVal !== null ? `${retVal}%` : "—"
                        ) : (
                          ltvVal !== null ? `৳${ltvVal.toLocaleString()}` : "—"
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: CUSTOMER SEGMENTATION & 1-CLICK CAMPAIGN TARGETING */}
      <div className="bg-white border border-bindu-border-grey rounded-lg overflow-hidden shadow-sm space-y-6">
        
        {/* Table Filter Bar */}
        <div className="p-6 border-b border-bindu-border-grey flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-lg font-bold text-bindu-navy">
              Customer Lifetime Value Directory & Concierge Triggers
            </h3>
            <p className="text-xs text-bindu-text-muted">
              Filter by loyalty tier, trigger personalized WhatsApp private previews, or export to Meta/Google Ads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={handleExportCSV}
              variant="outline"
              className="text-xs font-bold uppercase tracking-wider border-slate-300 text-bindu-navy hover:bg-slate-50"
            >
              <Download className="w-4 h-4 mr-2 text-emerald-600" />
              Export Custom Audience CSV ({filteredCustomers.length})
            </Button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by patron name, email, phone..."
              className="text-xs pl-9 bg-slate-50"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {["ALL", "VIP Arc Gold", "Loyal Member", "At Risk", "New Patron"].map((seg) => (
              <button
                key={seg}
                onClick={() => setSelectedSegment(seg)}
                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-all ${
                  selectedSegment === seg
                    ? "bg-bindu-navy text-white shadow"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {seg}
              </button>
            ))}
          </div>
        </div>

        {/* Customer Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] font-bold border-b border-bindu-border-grey">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Loyalty Segment</th>
                <th className="p-4 text-right">Lifetime Spend (LTV)</th>
                <th className="p-4 text-center">Orders</th>
                <th className="p-4 text-right">Avg Order Value</th>
                <th className="p-4 text-center">Last Active</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 uppercase tracking-widest text-xs">
                    No customers found matching this segment.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => {
                  const badge = SEGMENT_BADGES[cust.segment] || SEGMENT_BADGES["New Patron"]
                  return (
                    <tr key={cust.id} className="hover:bg-amber-50/20 transition-colors">
                      <td className="p-4">
                        <strong className="text-slate-800 block text-xs">{cust.name}</strong>
                        <span className="text-[11px] text-slate-500 block">{cust.email}</span>
                        <span className="text-[10px] font-mono text-slate-400">{cust.phone}</span>
                      </td>

                      <td className="p-4">
                        <span className={`inline-block px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded border ${badge.bg} ${badge.text} ${badge.border}`}>
                          {cust.segment}
                        </span>
                      </td>

                      <td className="p-4 text-right">
                        <span className="font-mono font-bold text-sm text-bindu-navy block">
                          ৳{cust.ltv.toLocaleString()}
                        </span>
                      </td>

                      <td className="p-4 text-center font-bold text-slate-700">
                        {cust.orderCount}
                      </td>

                      <td className="p-4 text-right font-mono text-slate-600">
                        ৳{Math.round(cust.avgOrderValue).toLocaleString()}
                      </td>

                      <td className="p-4 text-center text-slate-500 text-[11px]">
                        {cust.daysSinceLastOrder !== null ? `${cust.daysSinceLastOrder} days ago` : "Recent"}
                      </td>

                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleOpenWhatsAppCampaign(cust)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold uppercase tracking-wider rounded transition-colors shadow-sm"
                        >
                          <MessageCircle className="w-3 h-3" />
                          WhatsApp VIP Note
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* WHATSAPP VIP CONCIERGE CAMPAIGN MODAL */}
      {campaignModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg border border-slate-200 shadow-2xl rounded-xl overflow-hidden flex flex-col">
            
            <div className="bg-bindu-navy text-white px-6 py-4 flex flex-wrap gap-2 items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-widest">VIP Concierge Campaign</h3>
                  <p className="text-[10px] text-slate-300">Targeting {selectedCustomer.name} ({selectedCustomer.segment})</p>
                </div>
              </div>
              <button onClick={() => setCampaignModalOpen(false)} className="text-slate-300 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
                <div className="flex flex-wrap gap-2 justify-between font-bold text-amber-950">
                  <span>Recipient: {selectedCustomer.name}</span>
                  <span className="font-mono">{selectedCustomer.phone}</span>
                </div>
                <div className="text-slate-600">
                  Lifetime Value: <strong>৳{selectedCustomer.ltv.toLocaleString()}</strong> ({selectedCustomer.orderCount} orders)
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block mb-1.5">
                  Personalized Message Note
                </label>
                <textarea
                  rows={4}
                  value={campaignNote}
                  onChange={(e) => setCampaignNote(e.target.value)}
                  className="w-full text-xs p-3 border rounded-lg resize-none font-sans text-slate-800"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <a
                  href={`https://wa.me/${selectedCustomer.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                    `Assalamu Alaikum ${selectedCustomer.name},\n\n${campaignNote}\n\n👑 Bindu Premium Concierge`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1"
                >
                  <Button className="w-full bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold uppercase tracking-widest py-6">
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Launch WhatsApp Chat
                  </Button>
                </a>
                <Button
                  variant="outline"
                  onClick={() => setCampaignModalOpen(false)}
                  className="text-xs font-bold uppercase tracking-widest py-6"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
