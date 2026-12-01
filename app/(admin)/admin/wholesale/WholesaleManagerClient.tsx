"use client"

import React, { useState } from "react"
import {
  Building2,
  Plus,
  Printer,
  MessageCircle,
  FileText,
  DollarSign,
  TrendingUp,
  Package,
  CheckCircle2,
  Clock,
  Trash2,
  Search,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  X,
  Copy,
  Check
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { WholesaleQuotation, WholesaleItem } from "@/lib/wholesale/data"

const AVAILABLE_PRODUCTS = [
  { name: "Imperial Jacquard Royal Panjabi - Navy", sku: "PAN-JAC-NVY", retail: 5450, defaultWholesale: 3500 },
  { name: "Signature Supima Cotton 240 GSM Polo - White", sku: "POLO-SUP-WHT", retail: 2400, defaultWholesale: 1550 },
  { name: "Signature Supima Cotton 240 GSM Polo - Navy", sku: "POLO-SUP-NVY", retail: 2400, defaultWholesale: 1550 },
  { name: "Heritage Fine Cotton Formal Shirt - White", sku: "SHIRT-FC-WHT", retail: 3800, defaultWholesale: 2450 },
  { name: "Heavy Zari Embroidered Festive Silk Kurta", sku: "KURTA-ZARI-GLD", retail: 6800, defaultWholesale: 4200 }
]

export function WholesaleManagerClient({ initialQuotes }: { initialQuotes: WholesaleQuotation[] }) {
  const [quotes, setQuotes] = useState<WholesaleQuotation[]>(initialQuotes)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  
  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [viewProformaModal, setViewProformaModal] = useState<WholesaleQuotation | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)

  // New Quotation Form States
  const [businessName, setBusinessName] = useState("")
  const [contactPerson, setContactPerson] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [tradeLicense, setTradeLicense] = useState("")
  const [district, setDistrict] = useState("Dhaka")
  const [address, setAddress] = useState("")
  const [paymentTerms, setPaymentTerms] = useState("50% Advance Bank Transfer + 50% Upon Delivery via Steadfast Cargo")
  const [notes, setNotes] = useState("")
  const [transportFee, setTransportFee] = useState("2500")
  const [advancePaid, setAdvancePaid] = useState("0")

  // Items in new quotation
  const [builderItems, setBuilderItems] = useState<WholesaleItem[]>([
    {
      id: "item-1",
      productName: AVAILABLE_PRODUCTS[0].name,
      sku: AVAILABLE_PRODUCTS[0].sku,
      retailPrice: AVAILABLE_PRODUCTS[0].retail,
      negotiatedWholesalePrice: AVAILABLE_PRODUCTS[0].defaultWholesale,
      quantitiesBySize: { "38": 10, "40": 20, "42": 25, "44": 15 },
      totalUnits: 70,
      lineTotal: 70 * AVAILABLE_PRODUCTS[0].defaultWholesale
    }
  ])

  // Financial Metrics
  const totalWholesaleGMV = quotes.reduce((acc, q) => acc + q.totalAmount, 0)
  const totalAdvanceCollected = quotes.reduce((acc, q) => acc + q.advancePaid, 0)
  const totalReceivables = quotes.reduce((acc, q) => acc + q.balanceDue, 0)
  const totalUnitsAllQuotes = quotes.reduce(
    (acc, q) => acc + q.items.reduce((iAcc, item) => iAcc + item.totalUnits, 0),
    0
  )

  // Filtered Quotes
  const filteredQuotes = quotes.filter((q) => {
    const matchesSearch =
      q.quoteNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.retailer.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.retailer.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.retailer.phone.includes(searchQuery)
    if (!matchesSearch) return false

    if (statusFilter !== "ALL") return q.status === statusFilter
    return true
  })

  // Handle builder item updates
  const handleUpdateItemSize = (index: number, sizeKey: string, val: number) => {
    const updated = [...builderItems]
    const item = { ...updated[index] }
    item.quantitiesBySize = { ...item.quantitiesBySize, [sizeKey]: Math.max(0, val) }
    
    const totalUnits = Object.values(item.quantitiesBySize).reduce((a, b) => a + b, 0)
    item.totalUnits = totalUnits
    item.lineTotal = totalUnits * item.negotiatedWholesalePrice
    updated[index] = item
    setBuilderItems(updated)
  }

  const handleUpdateItemPrice = (index: number, priceVal: number) => {
    const updated = [...builderItems]
    const item = { ...updated[index] }
    item.negotiatedWholesalePrice = Math.max(0, priceVal)
    item.lineTotal = item.totalUnits * item.negotiatedWholesalePrice
    updated[index] = item
    setBuilderItems(updated)
  }

  const handleAddItem = () => {
    const newProd = AVAILABLE_PRODUCTS[builderItems.length % AVAILABLE_PRODUCTS.length]
    setBuilderItems([
      ...builderItems,
      {
        id: `item-${Date.now()}`,
        productName: newProd.name,
        sku: newProd.sku,
        retailPrice: newProd.retail,
        negotiatedWholesalePrice: newProd.defaultWholesale,
        quantitiesBySize: { "38": 5, "40": 10, "42": 15, "44": 10 },
        totalUnits: 40,
        lineTotal: 40 * newProd.defaultWholesale
      }
    ])
  }

  const handleRemoveItem = (index: number) => {
    if (builderItems.length <= 1) return
    setBuilderItems(builderItems.filter((_, i) => i !== index))
  }

  // Builder Calculations
  const builderSubtotal = builderItems.reduce((acc, it) => acc + it.lineTotal, 0)
  const builderTotal = builderSubtotal + (Number(transportFee) || 0)
  const builderBalanceDue = builderTotal - (Number(advancePaid) || 0)

  // Submit New Quotation
  const handleCreateQuotation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!businessName || !phone || builderItems.length === 0) {
      alert("Please fill in business name, phone, and at least one item.")
      return
    }

    try {
      const res = await fetch("/api/admin/wholesale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          retailer: {
            businessName,
            contactPerson: contactPerson || businessName,
            phone,
            email: email || "wholesale@partner.bd",
            tradeLicenseNo: tradeLicense,
            deliveryAddress: address || "Retail Showroom",
            district
          },
          items: builderItems,
          subtotal: builderSubtotal,
          transportFee: Number(transportFee) || 0,
          totalAmount: builderTotal,
          advancePaid: Number(advancePaid) || 0,
          paymentTerms,
          notes
        })
      })

      const data = await res.json()
      if (res.ok && data.quote) {
        setQuotes([data.quote, ...quotes])
        setCreateModalOpen(false)
        setViewProformaModal(data.quote)
      } else {
        alert(data.error || "Failed to create quotation")
      }
    } catch (err) {
      alert("Error creating quotation")
    }
  }

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2000)
  }

  return (
    <div className="space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-bindu-border-grey pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-400/10 text-amber-800 text-[10px] font-bold uppercase tracking-widest rounded border border-amber-400/30 mb-2">
            <Building2 className="w-3.5 h-3.5 text-amber-600" />
            B2B Wholesale & Custom Quotation Suite
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-bindu-navy">
            Retail Stockist Proforma & Bulk Purchase Manager
          </h1>
          <p className="text-xs text-bindu-text-muted mt-1">
            Exclusive admin-only wholesale quotation engine, bulk size matrix pricing, and official PDF proforma invoice generator.
          </p>
        </div>

        <Button
          onClick={() => setCreateModalOpen(true)}
          className="bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest px-6 shadow"
        >
          <Plus className="w-4 h-4 mr-2 text-amber-300" />
          Create New Wholesale Proforma
        </Button>
      </div>

      {/* KPI METRICS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-bindu-border-grey p-5 rounded-lg shadow-sm">
          <div className="flex flex-wrap gap-2 items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest">Total Wholesale Pipeline</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-bindu-navy">
            ৳{totalWholesaleGMV.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
            Across active stockist orders
          </p>
        </div>

        <div className="bg-white border border-bindu-border-grey p-5 rounded-lg shadow-sm">
          <div className="flex flex-wrap gap-2 items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest">Advance Received (Bank)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-emerald-700">
            ৳{totalAdvanceCollected.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
            50% production advances secured
          </p>
        </div>

        <div className="bg-white border border-bindu-border-grey p-5 rounded-lg shadow-sm">
          <div className="flex flex-wrap gap-2 items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest">Balance Receivables (COD/Cargo)</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-amber-900">
            ৳{totalReceivables.toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
            Due upon Steadfast cargo handover
          </p>
        </div>

        <div className="bg-white border border-bindu-border-grey p-5 rounded-lg shadow-sm">
          <div className="flex flex-wrap gap-2 items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest">Total Bulk Garment Units</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-serif text-2xl font-bold text-blue-900">
            {totalUnitsAllQuotes} Units
          </div>
          <p className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100">
            Panjabis, Polos & Shirts batching
          </p>
        </div>
      </div>

      {/* FILTER & SEARCH */}
      <div className="bg-white border border-bindu-border-grey p-4 rounded-lg shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search stockist, quote #, district..."
            className="text-xs pl-9 bg-slate-50"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {["ALL", "SENT", "APPROVED", "DISPATCHED"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-all ${
                statusFilter === st
                  ? "bg-bindu-navy text-white shadow"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* PROFORMA INVOICES TABLE */}
      <div className="bg-white border border-bindu-border-grey rounded-lg overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] font-bold border-b border-bindu-border-grey">
              <tr>
                <th className="p-4">Proforma # & Date</th>
                <th className="p-4">Stockist / Retail Partner</th>
                <th className="p-4">Volume & SKUs</th>
                <th className="p-4">Total Amount (BDT)</th>
                <th className="p-4">Advance / Due</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredQuotes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 uppercase tracking-widest text-xs">
                    No wholesale quotations found.
                  </td>
                </tr>
              ) : (
                filteredQuotes.map((quote) => {
                  const totalUnits = quote.items.reduce((acc, it) => acc + it.totalUnits, 0)

                  return (
                    <tr key={quote.id} className="hover:bg-amber-50/20 transition-colors">
                      <td className="p-4">
                        <span className="font-mono font-bold text-bindu-navy block text-xs">
                          {quote.quoteNumber}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(quote.createdAt).toLocaleDateString("en-BD", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </td>

                      <td className="p-4">
                        <strong className="text-slate-900 block text-xs">{quote.retailer.businessName}</strong>
                        <span className="text-[11px] text-slate-600 block">
                          Attn: {quote.retailer.contactPerson} ({quote.retailer.district})
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{quote.retailer.phone}</span>
                      </td>

                      <td className="p-4">
                        <span className="font-bold text-slate-800 block text-xs">{totalUnits} Units</span>
                        <span className="text-[10px] text-slate-500 truncate max-w-[200px] block">
                          {quote.items.map((i) => i.productName.split(" ")[0] + " " + i.productName.split(" ")[1]).join(", ")}
                        </span>
                      </td>

                      <td className="p-4">
                        <span className="font-serif font-bold text-sm text-bindu-navy block">
                          ৳{quote.totalAmount.toLocaleString()}
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono">
                          Incl. ৳{quote.transportFee} Cargo
                        </span>
                      </td>

                      <td className="p-4">
                        <div className="space-y-0.5 text-[11px]">
                          <div className="text-emerald-700 font-semibold">
                            Paid: ৳{quote.advancePaid.toLocaleString()}
                          </div>
                          <div className="text-amber-900 font-mono">
                            Due: ৳{quote.balanceDue.toLocaleString()}
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <span className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${
                          quote.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                            : quote.status === "DISPATCHED"
                            ? "bg-blue-100 text-blue-800 border border-blue-300"
                            : "bg-amber-100 text-amber-800 border border-amber-300"
                        }`}>
                          {quote.status}
                        </span>
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setViewProformaModal(quote)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-bindu-navy hover:bg-bindu-orange text-white text-[11px] font-bold uppercase tracking-wider rounded transition-colors shadow-sm"
                          >
                            <FileText className="w-3 h-3" />
                            View Proforma
                          </button>
                          <a
                            href={`https://wa.me/${quote.retailer.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                              `Assalamu Alaikum ${quote.retailer.contactPerson},\n\nHere is your official Bindu Premium Wholesale Proforma Invoice #${quote.quoteNumber} for ${quote.retailer.businessName}.\n\nTotal: ৳${quote.totalAmount.toLocaleString()} (${totalUnits} units)\nTerms: ${quote.paymentTerms}\n\n👑 Bindu Premium Wholesale Accounts`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded transition-colors"
                            title="Send via WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: CREATE NEW WHOLESALE PROFORMA INVOICE */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-4xl border border-slate-200 shadow-2xl rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="bg-bindu-navy text-white px-6 py-4 flex flex-wrap gap-2 items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-widest">New Wholesale Proforma Generator</h3>
                  <p className="text-[10px] text-slate-300">Custom B2B negotiated pricing & bulk size breakdown</p>
                </div>
              </div>
              <button onClick={() => setCreateModalOpen(false)} className="text-slate-300 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleCreateQuotation} className="p-6 overflow-y-auto flex-1 space-y-6">
              
              {/* Stockist Details */}
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-widest text-bindu-navy border-b border-slate-200 pb-2 mb-3">
                  1. Retailer / Corporate Buyer Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600">Business / Store Name *</label>
                    <Input required value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Elegance Boutique" className="text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600">Contact Person *</label>
                    <Input required value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="e.g. Mr. Tanvir Hasan" className="text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600">Mobile Phone (BD) *</label>
                    <Input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" className="text-xs font-mono" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600">Trade License / BIN #</label>
                    <Input value={tradeLicense} onChange={(e) => setTradeLicense(e.target.value)} placeholder="TR-DH-89410" className="text-xs font-mono" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600">Shipping District</label>
                    <Input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="e.g. Sylhet, Chattogram" className="text-xs" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600">Delivery Address</label>
                    <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Shop address / warehouse" className="text-xs" />
                  </div>
                </div>
              </div>

              {/* Multi-Item SKU Matrix */}
              <div>
                <div className="flex flex-wrap gap-2 justify-between items-center border-b border-slate-200 pb-2 mb-3">
                  <h4 className="text-[11px] font-bold uppercase tracking-widest text-bindu-navy">
                    2. Garments & Bulk Size Matrix
                  </h4>
                  <Button type="button" onClick={handleAddItem} variant="outline" className="text-[10px] font-bold uppercase h-7 px-3 border-bindu-navy text-bindu-navy">
                    + Add Another Product
                  </Button>
                </div>

                <div className="space-y-4">
                  {builderItems.map((item, index) => (
                    <div key={item.id} className="p-4 border rounded-lg bg-slate-50 space-y-3">
                      <div className="flex flex-wrap gap-2 justify-between items-center">
                        <div className="flex-1 max-w-xs">
                          <label className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Product SKU</label>
                          <select
                            value={item.productName}
                            onChange={(e) => {
                              const found = AVAILABLE_PRODUCTS.find((p) => p.name === e.target.value) || AVAILABLE_PRODUCTS[0]
                              const updated = [...builderItems]
                              updated[index] = {
                                ...updated[index],
                                productName: found.name,
                                sku: found.sku,
                                retailPrice: found.retail,
                                negotiatedWholesalePrice: found.defaultWholesale,
                                lineTotal: updated[index].totalUnits * found.defaultWholesale
                              }
                              setBuilderItems(updated)
                            }}
                            className="w-full text-xs p-1.5 border rounded bg-white font-semibold text-bindu-navy"
                          >
                            {AVAILABLE_PRODUCTS.map((p) => (
                              <option key={p.sku} value={p.name}>
                                {p.name} (Retail ৳{p.retail})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="w-40">
                          <label className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Negotiated Wholesale (৳)</label>
                          <Input
                            type="number"
                            value={item.negotiatedWholesalePrice}
                            onChange={(e) => handleUpdateItemPrice(index, Number(e.target.value))}
                            className="text-xs font-mono font-bold bg-white"
                          />
                        </div>

                        <div className="text-right">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Line Total</span>
                          <span className="font-serif font-bold text-sm text-bindu-navy">৳{item.lineTotal.toLocaleString()}</span>
                          {builderItems.length > 1 && (
                            <button type="button" onClick={() => handleRemoveItem(index)} className="text-rose-600 text-[10px] block mt-1 hover:underline">
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Size Matrix Grid */}
                      <div className="pt-2 border-t border-slate-200">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                          Quantity per Size ({item.totalUnits} Total Units):
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                          {["38", "40", "42", "44", "46"].map((sz) => (
                            <div key={sz} className="text-center bg-white p-1.5 border rounded">
                              <span className="text-[9px] font-bold block text-slate-500 mb-1">Size {sz}</span>
                              <input
                                type="number"
                                min="0"
                                value={item.quantitiesBySize[sz] || 0}
                                onChange={(e) => handleUpdateItemSize(index, sz, Number(e.target.value))}
                                className="w-full text-center text-xs font-bold font-mono border-0 focus:ring-0 p-0"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financials & Payment Terms */}
              <div className="p-4 bg-amber-50/60 border border-amber-300 rounded-lg space-y-4">
                <h4 className="text-[11px] font-bold uppercase tracking-widest text-amber-950">
                  3. Payment Terms & Steadfast Cargo Delivery
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600">Steadfast Cargo Transport (৳)</label>
                    <Input
                      type="number"
                      value={transportFee}
                      onChange={(e) => setTransportFee(e.target.value)}
                      className="text-xs font-mono bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600">Advance Bank Payment Received (৳)</label>
                    <Input
                      type="number"
                      value={advancePaid}
                      onChange={(e) => setAdvancePaid(e.target.value)}
                      className="text-xs font-mono bg-white font-bold text-emerald-700"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-600">Balance Due on Delivery</label>
                    <div className="p-2 bg-white border rounded text-xs font-serif font-bold text-bindu-navy">
                      ৳{builderBalanceDue.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-600">Payment Terms</label>
                  <Input
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    className="text-xs bg-white"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex flex-wrap justify-end gap-3 border-t border-slate-200">
                <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)} className="text-xs font-bold uppercase">
                  Cancel
                </Button>
                <Button type="submit" className="bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest px-8">
                  Generate & Save Proforma (৳{builderTotal.toLocaleString()})
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: PRINTABLE OFFICIAL PROFORMA INVOICE VIEW */}
      {viewProformaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white w-full max-w-4xl border border-slate-200 shadow-2xl rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Actions Header */}
            <div className="bg-bindu-navy text-white px-6 py-4 flex flex-wrap gap-2 items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <span className="text-sm font-bold uppercase tracking-widest">
                  Proforma Invoice #{viewProformaModal.quoteNumber}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  onClick={() => window.print()}
                  className="bg-amber-400 hover:bg-amber-500 text-bindu-navy text-xs font-bold uppercase tracking-widest py-4 px-5"
                >
                  <Printer className="w-4 h-4 mr-2" />
                  Print Official Proforma PDF
                </Button>
                <button onClick={() => setViewProformaModal(null)} className="text-slate-300 hover:text-white p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Proforma Document Body */}
            <div className="p-8 md:p-12 overflow-y-auto flex-1 bg-white space-y-8 print:p-0">
              
              {/* Top Letterhead */}
              <div className="flex flex-wrap gap-2 justify-between items-start border-b-2 border-bindu-navy pb-6">
                <div>
                  <h2 className="font-extrabold text-2xl text-bindu-navy tracking-tight uppercase">
                    BINDU PREMIUM
                  </h2>
                  <span className="text-[10px] tracking-[0.25em] font-mono text-amber-700 uppercase font-bold block">
                    WHOLESALE & BESPOKE TRADE DIVISION
                  </span>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-sm">
                    Plot 18, Tejgaon Industrial Area, Dhaka-1208, Bangladesh<br />
                    BIN/VAT: 004829104-0102 • trade@bindupremium.com
                  </p>
                </div>

                <div className="text-right">
                  <div className="bg-bindu-navy text-white text-xs font-bold uppercase px-4 py-1 inline-block mb-2">
                    PROFORMA INVOICE
                  </div>
                  <div className="font-mono text-xs space-y-0.5">
                    <div><strong>Invoice No:</strong> {viewProformaModal.quoteNumber}</div>
                    <div><strong>Issue Date:</strong> {new Date(viewProformaModal.createdAt).toLocaleDateString()}</div>
                    <div><strong>Valid Until:</strong> {new Date(viewProformaModal.validUntil).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>

              {/* Bill To / Consignee */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#FAF9F6] p-5 border border-slate-200 rounded-lg text-xs">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block mb-1">CONSIGNEE / STOCKIST:</span>
                  <strong className="text-sm text-bindu-navy block">{viewProformaModal.retailer.businessName}</strong>
                  <p className="text-slate-700">Attn: {viewProformaModal.retailer.contactPerson}</p>
                  <p className="text-slate-600">{viewProformaModal.retailer.deliveryAddress}</p>
                  <p className="text-slate-600">{viewProformaModal.retailer.district}, Bangladesh</p>
                  {viewProformaModal.retailer.tradeLicenseNo && (
                    <p className="font-mono text-[10px] text-slate-500 mt-1">Trade License: {viewProformaModal.retailer.tradeLicenseNo}</p>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block mb-1">CARGO & LOGISTICS:</span>
                  <strong className="text-slate-800 block">Steadfast Secured Bulk Cargo</strong>
                  <p className="text-slate-600">Delivery to {viewProformaModal.retailer.district} Hub</p>
                  <p className="font-mono text-slate-700">{viewProformaModal.retailer.phone}</p>
                  <p className="text-slate-500 text-[11px]">{viewProformaModal.retailer.email}</p>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto"><table className="w-full text-left text-xs border border-slate-200">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[9px] border-b border-slate-200">
                  <tr>
                    <th className="p-3">Item Description & SKU</th>
                    <th className="p-3 text-center">Size Breakdown</th>
                    <th className="p-3 text-center">Qty (Units)</th>
                    <th className="p-3 text-right">Wholesale Rate</th>
                    <th className="p-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {viewProformaModal.items.map((it) => (
                    <tr key={it.id}>
                      <td className="p-3">
                        <strong className="text-slate-900 block">{it.productName}</strong>
                        <span className="font-mono text-[10px] text-slate-400">SKU: {it.sku}</span>
                      </td>
                      <td className="p-3 text-center font-mono text-[11px] text-slate-600">
                        {Object.entries(it.quantitiesBySize).map(([sz, q]) => `${sz}:${q}`).join(" | ")}
                      </td>
                      <td className="p-3 text-center font-bold text-slate-800 font-mono">
                        {it.totalUnits}
                      </td>
                      <td className="p-3 text-right font-mono font-semibold">
                        ৳{it.negotiatedWholesalePrice.toLocaleString()}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-bindu-navy">
                        ৳{it.lineTotal.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>

              {/* Summary & Bank Routing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-2">
                
                {/* Bank Account Details */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded text-xs space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block mb-1">
                    Official Bank Settlement Routing:
                  </span>
                  <div><strong>Account Name:</strong> BINDU LUXURY APPARELS LTD.</div>
                  <div><strong>Bank:</strong> City Bank Limited (Gulshan Branch)</div>
                  <div className="font-mono"><strong>A/C No:</strong> 1102-84920-BINDU</div>
                  <div className="font-mono"><strong>Routing No:</strong> 225272314</div>
                  <div className="pt-1 text-[11px] text-slate-500 font-mono">
                    bKash Merchant: 01700-000000 (Counter 1)
                  </div>
                </div>

                {/* Totals */}
                <div className="space-y-2 text-xs border-t border-slate-200 pt-2">
                  <div className="flex flex-wrap gap-2 justify-between text-slate-600">
                    <span>Subtotal ({viewProformaModal.items.reduce((a, b) => a + b.totalUnits, 0)} Units):</span>
                    <span className="font-mono font-semibold">৳{viewProformaModal.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-between text-slate-600">
                    <span>Steadfast Cargo Transport Fee:</span>
                    <span className="font-mono font-semibold">৳{viewProformaModal.transportFee.toLocaleString()}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-between font-bold text-sm text-bindu-navy border-t border-slate-300 pt-2">
                    <span>Total Proforma Value:</span>
                    <span className="font-serif text-lg">৳{viewProformaModal.totalAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-between text-emerald-700 font-semibold pt-1 border-t border-slate-200">
                    <span>Advance Received:</span>
                    <span className="font-mono">৳{viewProformaModal.advancePaid.toLocaleString()}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 justify-between text-amber-900 font-bold bg-amber-50 p-2 rounded">
                    <span>Balance Due on Delivery:</span>
                    <span className="font-mono text-sm">৳{viewProformaModal.balanceDue.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Signatures & Seal */}
              <div className="pt-12 flex flex-wrap gap-2 justify-between items-end text-center text-xs border-t border-slate-200">
                <div>
                  <div className="w-40 border-b border-slate-400 mb-1" />
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Consignee Acceptance</span>
                </div>
                <div>
                  <div className="w-48 border-b-2 border-bindu-navy mb-1 mx-auto text-[10px] font-bold uppercase text-bindu-navy">
                    Bindu Premium Accounts
                  </div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Authorized Signatory</span>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  )
}
