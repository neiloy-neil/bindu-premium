"use client"

import React, { useState } from "react"
import {
  MessageSquare,
  Smartphone,
  Send,
  CheckCheck,
  ShieldCheck,
  Zap,
  Sparkles,
  RefreshCw,
  Clock,
  Phone,
  CheckCircle2,
  AlertCircle,
  Truck,
  ExternalLink,
  MessageCircle,
  Sliders,
  Layers
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  NotificationType,
  NotificationLog,
  generateNotificationMessage
} from "@/lib/notifications/engine"

const TEMPLATE_TABS = [
  { id: "ORDER_CONFIRMED" as NotificationType, label: "1. Order Confirmed", badge: "Instant Checkout" },
  { id: "STEADFAST_DISPATCHED" as NotificationType, label: "2. Steadfast Dispatched", badge: "Warehouse Handover" },
  { id: "OUT_FOR_DELIVERY" as NotificationType, label: "3. Out for Delivery & OTP", badge: "Rider Approaching" },
  { id: "DELIVERED_VIP_POINTS" as NotificationType, label: "4. Delivered & VIP Points", badge: "Loyalty Credited" }
]

export function NotificationConsoleClient({ initialLogs }: { initialLogs: NotificationLog[] }) {
  const [activeTemplate, setActiveTemplate] = useState<NotificationType>("ORDER_CONFIRMED")
  const [simulatorChannel, setSimulatorChannel] = useState<"WHATSAPP" | "SMS">("WHATSAPP")
  const [logs, setLogs] = useState<NotificationLog[]>(initialLogs)

  // Test Dispatch Form States
  const [testName, setTestName] = useState("Tanvir Ahmed")
  const [testPhone, setTestPhone] = useState("01711223344")
  const [testOrder, setTestOrder] = useState("BIN-10512")
  const [testTotal, setTestTotal] = useState("5850")
  const [selectedChannel, setSelectedChannel] = useState<"BOTH" | "WHATSAPP" | "SMS">("BOTH")
  const [isSending, setIsSending] = useState(false)
  const [sendSuccessToast, setSendSuccessToast] = useState<string | null>(null)

  // Dynamic preview payload
  const previewData = {
    recipientName: testName || "Patron",
    recipientPhone: testPhone || "01700000000",
    orderNumber: testOrder || "BIN-10512",
    total: Number(testTotal) || 5850,
    itemsSummary: "1x Royal Jacquard Silk Panjabi (Navy, 42)",
    steadfastCode: "ST-DH-89410",
    estimatedDate: "Tomorrow by 6:00 PM",
    riderPhone: "+880 1711-234567",
    deliveryOtp: "4892",
    pointsEarned: Math.floor((Number(testTotal) || 5850) * 0.05),
    vipTier: "Gold Flagship"
  }

  const currentMessages = generateNotificationMessage(activeTemplate, previewData)

  const handleSendTestNotification = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSending(true)

    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeTemplate,
          recipientName: testName,
          recipientPhone: testPhone,
          orderNumber: testOrder,
          total: testTotal,
          channel: selectedChannel
        })
      })

      const data = await res.json()
      if (res.ok && data.logs) {
        setLogs((prev) => [...data.logs, ...prev])
        setSendSuccessToast(`Test notification sent successfully to ${testPhone}!`)
        setTimeout(() => setSendSuccessToast(null), 4000)
      } else {
        alert(data.error || "Failed to dispatch notification")
      }
    } catch (err) {
      alert("Error contacting notification gateway")
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Toast */}
      {sendSuccessToast && (
        <div className="fixed top-20 right-6 z-50 bg-emerald-700 text-white px-5 py-3.5 shadow-2xl flex items-center gap-3 rounded border border-emerald-400 animate-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-200" />
          <span className="text-xs font-bold tracking-wider uppercase">{sendSuccessToast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-bindu-border-grey pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-800 text-[10px] font-bold uppercase tracking-widest rounded border border-emerald-500/30 mb-2">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            Automated Notification Engine
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-bindu-navy">
            WhatsApp & Greenweb SMS Control Center
          </h1>
          <p className="text-xs text-bindu-text-muted mt-1">
            Real-time transactional customer updates, bilingual transliteration templates, and live smartphone delivery simulation.
          </p>
        </div>

        {/* Gateway Health Status */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded text-xs text-emerald-900 font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            WhatsApp Cloud API: <span className="text-emerald-700 font-bold">Active</span>
          </div>
          <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded text-xs text-blue-900 font-semibold">
            <span className="w-2 h-2 rounded-full bg-blue-500" />
            Greenweb SMS: <span className="text-blue-700 font-bold">Masked (BINDU)</span>
          </div>
        </div>
      </div>

      {/* Template Selector Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {TEMPLATE_TABS.map((tab) => {
          const isActive = activeTemplate === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTemplate(tab.id)}
              className={`p-3.5 text-left border rounded-lg transition-all ${
                isActive
                  ? "border-amber-500 bg-amber-50/60 ring-1 ring-amber-500 shadow-sm"
                  : "border-bindu-border-grey bg-white hover:border-slate-300"
              }`}
            >
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded block w-fit mb-1.5">
                {tab.badge}
              </span>
              <h4 className="text-xs font-bold text-bindu-navy">{tab.label}</h4>
            </button>
          )
        })}
      </div>

      {/* 2-COLUMN LAYOUT: SIMULATOR (LEFT) + LIVE CONTROLS & TESTER (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Interactive Smartphone Simulator */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="sticky top-24 w-full max-w-[340px]">
            
            {/* Channel Switcher */}
            <div className="flex bg-slate-200 p-1 rounded-lg mb-3">
              <button
                onClick={() => setSimulatorChannel("WHATSAPP")}
                className={`flex-1 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-all flex items-center justify-center gap-1.5 ${
                  simulatorChannel === "WHATSAPP"
                    ? "bg-[#25D366] text-white shadow"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </button>
              <button
                onClick={() => setSimulatorChannel("SMS")}
                className={`flex-1 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-all flex items-center justify-center gap-1.5 ${
                  simulatorChannel === "SMS"
                    ? "bg-bindu-navy text-white shadow"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                SMS Text
              </button>
            </div>

            {/* Smartphone Outer Casing */}
            <div className="w-full bg-[#1A1A1A] p-3 rounded-[36px] shadow-2xl border-4 border-slate-700">
              
              {/* Screen Top Bar */}
              <div className="bg-black text-white text-[10px] px-5 pt-2 pb-1 rounded-t-[26px] flex flex-wrap gap-2 justify-between items-center font-mono">
                <span>09:41</span>
                <div className="w-16 h-3 bg-black rounded-full border border-slate-800" />
                <span>5G 100%</span>
              </div>

              {/* App Screen Content */}
              {simulatorChannel === "WHATSAPP" ? (
                // WhatsApp UI
                <div className="bg-[#0B141A] text-white h-[460px] rounded-b-[26px] flex flex-col justify-between overflow-hidden relative">
                  
                  {/* WhatsApp Header */}
                  <div className="bg-[#202C33] px-3 py-2.5 flex items-center gap-2.5 border-b border-white/10">
                    <div className="w-8 h-8 rounded-full bg-amber-400 border border-white/20 flex items-center justify-center text-bindu-navy font-bold text-xs">
                      👑
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold truncate">Bindu Premium</span>
                        <CheckCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      </div>
                      <span className="text-[9px] text-slate-400 block leading-none">Official Business Account</span>
                    </div>
                  </div>

                  {/* Chat Message Bubble */}
                  <div className="p-3 overflow-y-auto flex-1 space-y-3 bg-[radial-gradient(#202C33_1px,transparent_1px)] [background-size:16px_16px]">
                    <div className="text-center">
                      <span className="text-[8px] uppercase tracking-wider bg-[#182229] text-slate-400 px-2 py-0.5 rounded">
                        Today
                      </span>
                    </div>

                    <div className="bg-[#005C4B] p-3 rounded-xl rounded-tl-none text-xs leading-relaxed space-y-2 shadow max-w-[92%] relative">
                      <p className="whitespace-pre-line text-[11px] text-slate-100 font-sans">
                        {currentMessages.whatsapp}
                      </p>

                      <div className="flex items-center justify-end gap-1 text-[8px] text-slate-300">
                        <span>Just now</span>
                        <CheckCheck className="w-3 h-3 text-blue-300" />
                      </div>
                    </div>

                    {/* Interactive Action Buttons */}
                    <div className="space-y-1.5 max-w-[92%]">
                      <div className="bg-[#202C33] p-2 rounded-lg text-center text-[10px] font-bold text-[#00A884] cursor-pointer hover:bg-[#2A3942] transition-colors flex items-center justify-center gap-1.5">
                        <ExternalLink className="w-3 h-3" />
                        Track Parcel Status
                      </div>
                      <div className="bg-[#202C33] p-2 rounded-lg text-center text-[10px] font-bold text-[#00A884] cursor-pointer hover:bg-[#2A3942] transition-colors flex items-center justify-center gap-1.5">
                        <Phone className="w-3 h-3" />
                        WhatsApp Concierge Support
                      </div>
                    </div>
                  </div>

                  {/* Bottom Type Bar */}
                  <div className="bg-[#202C33] p-2 flex items-center gap-2 border-t border-white/10 text-[10px] text-slate-400">
                    <div className="flex-1 bg-[#2A3942] py-1 px-3 rounded-full">Type a message...</div>
                  </div>
                </div>
              ) : (
                // SMS Text UI
                <div className="bg-slate-100 text-slate-900 h-[460px] rounded-b-[26px] flex flex-col justify-between overflow-hidden relative">
                  
                  {/* SMS Header */}
                  <div className="bg-white px-3 py-3 text-center border-b border-slate-200">
                    <div className="w-8 h-8 rounded-full bg-bindu-navy text-white text-xs font-bold flex items-center justify-center mx-auto mb-1">
                      B
                    </div>
                    <span className="text-xs font-bold block text-bindu-navy">BINDU</span>
                    <span className="text-[9px] text-slate-400">Greenweb Masking Route</span>
                  </div>

                  {/* Message Bubble */}
                  <div className="p-3 overflow-y-auto flex-1 space-y-3">
                    <div className="bg-white border border-slate-200 p-3.5 rounded-2xl rounded-tl-none text-xs leading-relaxed text-slate-800 shadow-sm max-w-[90%]">
                      <p className="text-[11px] leading-relaxed">
                        {currentMessages.sms}
                      </p>
                      <span className="text-[8px] text-slate-400 text-right block mt-1">Delivered • SMS</span>
                    </div>
                  </div>

                  {/* Bottom Bar */}
                  <div className="bg-white p-2 text-center text-[9px] text-slate-400 border-t border-slate-200">
                    Text Message • Standard SMS
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>

        {/* Right Column: Template Config & Manual Test Dispatcher */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Test Dispatch Form */}
          <div className="bg-white border border-bindu-border-grey p-6 rounded-lg shadow-sm">
            <h3 className="font-serif text-lg font-bold text-bindu-navy mb-1 flex items-center gap-2">
              <Send className="w-4 h-4 text-amber-500" />
              Dispatch Real-Time Test Alert
            </h3>
            <p className="text-xs text-bindu-text-muted mb-5">
              Send this selected template immediately to any Bangladeshi customer mobile number.
            </p>

            <form onSubmit={handleSendTestNotification} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Customer Full Name</label>
                  <Input
                    value={testName}
                    onChange={(e) => setTestName(e.target.value)}
                    placeholder="e.g. Tanvir Ahmed"
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Recipient Mobile Number (BD)</label>
                  <Input
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="01711223344 / +880..."
                    className="text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Order Number</label>
                  <Input
                    value={testOrder}
                    onChange={(e) => setTestOrder(e.target.value)}
                    placeholder="BIN-10512"
                    className="text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy">Total Value (BDT)</label>
                  <Input
                    type="number"
                    value={testTotal}
                    onChange={(e) => setTestTotal(e.target.value)}
                    placeholder="5850"
                    className="text-xs font-mono"
                  />
                </div>
              </div>

              {/* Delivery Channel Radio */}
              <div className="space-y-1.5 pt-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-bindu-navy block">
                  Delivery Channel
                </label>
                <div className="flex gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="channel"
                      checked={selectedChannel === "BOTH"}
                      onChange={() => setSelectedChannel("BOTH")}
                      className="accent-bindu-navy"
                    />
                    <span>Both WhatsApp & SMS (Recommended)</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="channel"
                      checked={selectedChannel === "WHATSAPP"}
                      onChange={() => setSelectedChannel("WHATSAPP")}
                      className="accent-bindu-navy"
                    />
                    <span>WhatsApp Only</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="channel"
                      checked={selectedChannel === "SMS"}
                      onChange={() => setSelectedChannel("SMS")}
                      className="accent-bindu-navy"
                    />
                    <span>SMS Only</span>
                  </label>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSending}
                className="w-full bg-bindu-navy hover:bg-bindu-orange text-white text-xs font-bold uppercase tracking-widest py-6 shadow"
              >
                {isSending ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Dispatching via Greenweb / WhatsApp Cloud...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Send className="w-4 h-4" />
                    Dispatch Live Notification to {testPhone}
                  </span>
                )}
              </Button>
            </form>
          </div>

          {/* Raw Template Text Inspector */}
          <div className="bg-white border border-bindu-border-grey p-6 rounded-lg shadow-sm space-y-4">
            <h3 className="font-serif text-base font-bold text-bindu-navy flex flex-wrap gap-2 items-center justify-between">
              <span>Bilingual Template Text Inspector</span>
              <span className="text-[10px] font-mono font-normal text-slate-400">UTF-8 • Unicode Supported</span>
            </h3>

            <div className="space-y-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block mb-1">
                  WhatsApp Rich Message Payload:
                </span>
                <pre className="p-3 bg-slate-900 text-slate-200 text-[11px] rounded-lg overflow-x-auto whitespace-pre-wrap font-mono">
                  {currentMessages.whatsapp}
                </pre>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 block mb-1">
                  Greenweb SMS Payload (Transliteration):
                </span>
                <pre className="p-3 bg-slate-100 text-slate-800 text-[11px] rounded-lg overflow-x-auto whitespace-pre-wrap font-mono border border-slate-200">
                  {currentMessages.sms}
                </pre>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* TRANSACTIONAL DELIVERY LOGS TABLE */}
      <div className="bg-white border border-bindu-border-grey rounded-lg overflow-hidden shadow-sm">
        <div className="p-5 border-b border-bindu-border-grey flex flex-wrap gap-2 items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-bold text-bindu-navy">
              Live Notification Dispatch Logs
            </h3>
            <p className="text-xs text-bindu-text-muted">Real-time status across WhatsApp Cloud API and Greenweb BD gateways</p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded">
            {logs.length} Total Dispatches
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] font-bold border-b border-bindu-border-grey">
              <tr>
                <th className="p-4">Timestamp</th>
                <th className="p-4">Channel & Gateway</th>
                <th className="p-4">Recipient</th>
                <th className="p-4">Event Type</th>
                <th className="p-4">Message Snippet</th>
                <th className="p-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-mono text-slate-500 whitespace-nowrap">
                    {new Date(log.sentAt).toLocaleTimeString("en-BD", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      log.channel === "WHATSAPP" ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                    }`}>
                      {log.channel === "WHATSAPP" ? <MessageCircle className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
                      {log.gateway}
                    </span>
                  </td>
                  <td className="p-4">
                    <strong className="text-slate-800 block">{log.recipientName}</strong>
                    <span className="font-mono text-[10px] text-slate-500">{log.recipientPhone}</span>
                  </td>
                  <td className="p-4">
                    <span className="font-mono text-[10px] font-bold text-bindu-navy block">
                      {log.orderNumber}
                    </span>
                    <span className="text-[10px] text-slate-500 uppercase">{log.type.replace(/_/g, " ")}</span>
                  </td>
                  <td className="p-4 max-w-[280px]">
                    <p className="text-[11px] text-slate-600 truncate">{log.messageBody}</p>
                  </td>
                  <td className="p-4 text-right">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <CheckCheck className="w-3 h-3 text-blue-500" />
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
