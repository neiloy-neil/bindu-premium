"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Crown, Gift, Sparkles, Plus, Minus, Search, ShieldCheck,
  Award, TrendingUp, Sliders, Check, UserCheck, Zap
} from "lucide-react"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"

export type AdminCustomerLoyalty = {
  id: string
  name: string
  email: string
  phone: string
  currentBalance: number
  totalEarned: number
  totalRedeemed: number
  lifetimeSpend: number
  tier: "MEMBER" | "SILVER" | "GOLD"
  isOverridden: boolean
}

type LoyaltySettings = {
  pointsPerTaka: string
  pointsRedemptionRate: string
  tierSilverThreshold: string
  tierGoldThreshold: string
  tierSilverMultiplier: string
  tierGoldMultiplier: string
}

export function LoyaltyClient({
  customers,
  initialSettings,
}: {
  customers: AdminCustomerLoyalty[]
  initialSettings: LoyaltySettings
}) {
  const router = useRouter()
  const [settings, setSettings] = useState<LoyaltySettings>(initialSettings)
  const [isSavingSettings, setIsSavingSettings] = useState(false)

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTierFilter, setSelectedTierFilter] = useState<"ALL" | "GOLD" | "SILVER" | "MEMBER">("ALL")

  // Modal States
  const [adjustTargetUser, setAdjustTargetUser] = useState<AdminCustomerLoyalty | null>(null)
  const [adjustPoints, setAdjustPoints] = useState("")
  const [adjustType, setAdjustType] = useState<"ADD" | "DEDUCT">("ADD")
  const [adjustNote, setAdjustNote] = useState("")
  const [isAdjusting, setIsAdjusting] = useState(false)

  const [tierOverrideUser, setTierOverrideUser] = useState<AdminCustomerLoyalty | null>(null)
  const [selectedTierOverride, setSelectedTierOverride] = useState<"MEMBER" | "SILVER" | "GOLD">("GOLD")
  const [isOverridingTier, setIsOverridingTier] = useState(false)

  // Save Settings
  const handleSaveSettings = async () => {
    setIsSavingSettings(true)
    try {
      const res = await fetch("/api/admin/loyalty/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            points_per_taka: settings.pointsPerTaka,
            points_redemption_rate: settings.pointsRedemptionRate,
            tier_silver_threshold: settings.tierSilverThreshold,
            tier_gold_threshold: settings.tierGoldThreshold,
            tier_silver_multiplier: settings.tierSilverMultiplier,
            tier_gold_multiplier: settings.tierGoldMultiplier,
          },
        }),
      })
      if (res.ok) {
        toast.success("Loyalty & VIP tier rules saved successfully")
        router.refresh()
      } else {
        toast.error("Failed to save settings")
      }
    } catch {
      toast.error("Error saving settings")
    } finally {
      setIsSavingSettings(false)
    }
  }

  // Adjust Points
  const handleConfirmAdjust = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adjustTargetUser) return
    const numericPoints = parseInt(adjustPoints)
    if (isNaN(numericPoints) || numericPoints <= 0) {
      toast.error("Please enter a valid positive number of points")
      return
    }

    const finalPoints = adjustType === "ADD" ? numericPoints : -numericPoints
    setIsAdjusting(true)
    try {
      const res = await fetch("/api/admin/loyalty/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: adjustTargetUser.id,
          points: finalPoints,
          description: adjustNote.trim() || `Manual admin adjustment (${adjustType === "ADD" ? "+Granted" : "-Deducted"})`,
        }),
      })
      if (res.ok) {
        toast.success(`${adjustType === "ADD" ? "Granted" : "Deducted"} ${numericPoints} points for ${adjustTargetUser.name}`)
        setAdjustTargetUser(null)
        setAdjustPoints("")
        setAdjustNote("")
        router.refresh()
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to adjust points")
      }
    } catch {
      toast.error("Error communicating with server")
    } finally {
      setIsAdjusting(false)
    }
  }

  // Override Tier
  const handleConfirmTierOverride = async () => {
    if (!tierOverrideUser) return
    setIsOverridingTier(true)
    try {
      const res = await fetch("/api/admin/loyalty/override-tier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: tierOverrideUser.id,
          tier: selectedTierOverride,
        }),
      })
      if (res.ok) {
        toast.success(`VIP Tier for ${tierOverrideUser.name} updated to ${selectedTierOverride}`)
        setTierOverrideUser(null)
        router.refresh()
      } else {
        toast.error("Failed to update tier override")
      }
    } catch {
      toast.error("Error updating tier override")
    } finally {
      setIsOverridingTier(false)
    }
  }

  const filteredCustomers = customers.filter((c) => {
    const matchesTier = selectedTierFilter === "ALL" || c.tier === selectedTierFilter
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery)
    return matchesTier && matchesSearch
  })

  return (
    <div className="space-y-6">
      {/* Tier Summary KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="min-w-0 border-neutral-200 dark:border-neutral-800 bg-linear-to-br from-neutral-900 to-neutral-950 text-white shadow-xs">
          <CardContent className="p-5 flex flex-wrap gap-2 items-center justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" /> Tier 3 · Gold Flagship
              </span>
              <p className="text-2xl font-bold font-heading mt-1">
                {customers.filter((c) => c.tier === "GOLD").length} VIPs
              </p>
              <p className="text-xs text-neutral-400 mt-0.5">৳{Number(settings.tierGoldThreshold).toLocaleString()}+ spend · 2x Multiplier</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold">
              2.0x
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0 border-neutral-200 dark:border-neutral-800 bg-linear-to-br from-slate-800 to-slate-900 text-white shadow-xs">
          <CardContent className="p-5 flex flex-wrap gap-2 items-center justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-slate-300" /> Tier 2 · Silver Arc
              </span>
              <p className="text-2xl font-bold font-heading mt-1">
                {customers.filter((c) => c.tier === "SILVER").length} Members
              </p>
              <p className="text-xs text-slate-400 mt-0.5">৳{Number(settings.tierSilverThreshold).toLocaleString()}+ spend · 1.5x Multiplier</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-400/20 border border-slate-400/40 flex items-center justify-center text-slate-300 font-bold">
              1.5x
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0 border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs">
          <CardContent className="p-5 flex flex-wrap gap-2 items-center justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-neutral-500 flex items-center gap-1">
                <Gift className="w-3.5 h-3.5" /> Tier 1 · Arc Member
              </span>
              <p className="text-2xl font-bold font-heading text-neutral-900 dark:text-neutral-100 mt-1">
                {customers.filter((c) => c.tier === "MEMBER").length} Members
              </p>
              <p className="text-xs text-neutral-500 mt-0.5">Entry Tier · 1.0x Base Multiplier</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-400 font-bold">
              1.0x
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Settings Configuration Card */}
      <Card className="min-w-0 border-neutral-200 dark:border-neutral-800">
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-600" />
            VIP Tier Thresholds &amp; Multipliers Settings
          </CardTitle>
          <CardDescription className="text-xs">
            Configure spending milestones, multiplier rules, and conversion rate for loyalty points.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">Silver Arc Spend Threshold (৳)</label>
              <Input
                type="number"
                value={settings.tierSilverThreshold}
                onChange={(e) => setSettings({ ...settings, tierSilverThreshold: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">Silver Multiplier (x)</label>
              <Input
                type="number"
                step="0.1"
                value={settings.tierSilverMultiplier}
                onChange={(e) => setSettings({ ...settings, tierSilverMultiplier: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">Gold Flagship Spend Threshold (৳)</label>
              <Input
                type="number"
                value={settings.tierGoldThreshold}
                onChange={(e) => setSettings({ ...settings, tierGoldThreshold: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">Gold Multiplier (x)</label>
              <Input
                type="number"
                step="0.1"
                value={settings.tierGoldMultiplier}
                onChange={(e) => setSettings({ ...settings, tierGoldMultiplier: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">Redemption Rate (Points = ৳1)</label>
              <Input
                type="number"
                value={settings.pointsRedemptionRate}
                onChange={(e) => setSettings({ ...settings, pointsRedemptionRate: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">Points earned per ৳100 spent</label>
              <Input
                type="number"
                value={settings.pointsPerTaka}
                onChange={(e) => setSettings({ ...settings, pointsPerTaka: e.target.value })}
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              onClick={handleSaveSettings}
              disabled={isSavingSettings}
              className="bg-neutral-900 text-white hover:bg-neutral-800 text-xs uppercase font-bold tracking-wider"
            >
              {isSavingSettings ? "Saving..." : "Save Tier Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Customer VIP Loyalty Table */}
      <Card className="min-w-0 border-neutral-200 dark:border-neutral-800">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <CardTitle className="text-base">Customer VIP &amp; Points Roster</CardTitle>
              <CardDescription className="text-xs">
                Showing {filteredCustomers.length} of {customers.length} total customers
              </CardDescription>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, phone..."
                  className="pl-8 text-xs h-9"
                />
              </div>
              <select
                value={selectedTierFilter}
                onChange={(e) => setSelectedTierFilter(e.target.value as any)}
                className="text-xs h-9 px-2.5 bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded text-neutral-800 dark:text-neutral-200 outline-none"
              >
                <option value="ALL">All Tiers</option>
                <option value="GOLD">Gold Flagship</option>
                <option value="SILVER">Silver Arc</option>
                <option value="MEMBER">Member</option>
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border border-neutral-200 dark:border-neutral-800 overflow-hidden">
            <Table className="max-md:[&_:is(th,td):nth-child(3)]:hidden max-md:[&_:is(th,td):nth-child(5)]:hidden max-md:[&_:is(th,td):nth-child(6)]:hidden">
              <TableHeader className="bg-neutral-50 dark:bg-neutral-900">
                <TableRow>
                  <TableHead className="text-xs uppercase font-bold">Customer</TableHead>
                  <TableHead className="text-xs uppercase font-bold text-center">VIP Tier</TableHead>
                  <TableHead className="text-xs uppercase font-bold text-right">Lifetime Spend</TableHead>
                  <TableHead className="text-xs uppercase font-bold text-right">Balance</TableHead>
                  <TableHead className="text-xs uppercase font-bold text-right">Earned</TableHead>
                  <TableHead className="text-xs uppercase font-bold text-right">Redeemed</TableHead>
                  <TableHead className="text-xs uppercase font-bold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-xs text-neutral-500">
                      No matching customers found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCustomers.map((customer) => (
                    <TableRow key={customer.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50">
                      <TableCell>
                        <p className="font-bold text-xs text-neutral-900 dark:text-neutral-100">{customer.name}</p>
                        <p className="text-[11px] text-neutral-500">{customer.email}</p>
                        {customer.phone && <p className="text-[10px] text-neutral-400">{customer.phone}</p>}
                      </TableCell>

                      <TableCell className="text-center">
                        {customer.tier === "GOLD" ? (
                          <span className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-600 border border-amber-500/30 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">
                            <Crown className="w-3 h-3" /> Gold VIP {customer.isOverridden && "★"}
                          </span>
                        ) : customer.tier === "SILVER" ? (
                          <span className="inline-flex items-center gap-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">
                            <Award className="w-3 h-3" /> Silver Arc {customer.isOverridden && "★"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                            Member
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                        ৳{customer.lifetimeSpend.toLocaleString()}
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {customer.currentBalance.toLocaleString()} pts
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs text-neutral-600 dark:text-neutral-400">
                        {customer.totalEarned.toLocaleString()}
                      </TableCell>

                      <TableCell className="text-right font-mono text-xs text-neutral-600 dark:text-neutral-400">
                        {customer.totalRedeemed.toLocaleString()}
                      </TableCell>

                      <TableCell className="text-right space-x-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setTierOverrideUser(customer)
                            setSelectedTierOverride(customer.tier)
                          }}
                          className="text-[11px] h-7 px-2"
                        >
                          <UserCheck className="w-3 h-3 mr-1" /> Tier
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setAdjustTargetUser(customer)
                            setAdjustPoints("")
                            setAdjustNote("")
                          }}
                          className="text-[11px] h-7 px-2"
                        >
                          <Zap className="w-3 h-3 mr-1" /> Adjust
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Adjust Points Modal */}
      <Dialog open={!!adjustTargetUser} onOpenChange={(open) => !open && setAdjustTargetUser(null)}>
        <DialogContent className="max-w-[calc(100%-1rem)] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Manual Points Adjustment</DialogTitle>
            <DialogDescription className="text-xs">
              Grant or deduct loyalty points for <strong>{adjustTargetUser?.name}</strong> (Current balance: {adjustTargetUser?.currentBalance.toLocaleString()} pts)
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmAdjust} className="space-y-4 pt-2">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={adjustType === "ADD" ? "default" : "outline"}
                className={`flex-1 text-xs font-bold ${adjustType === "ADD" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}`}
                onClick={() => setAdjustType("ADD")}
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Grant Points (+)
              </Button>
              <Button
                type="button"
                variant={adjustType === "DEDUCT" ? "default" : "outline"}
                className={`flex-1 text-xs font-bold ${adjustType === "DEDUCT" ? "bg-red-600 hover:bg-red-700 text-white" : ""}`}
                onClick={() => setAdjustType("DEDUCT")}
              >
                <Minus className="w-3.5 h-3.5 mr-1" /> Deduct Points (−)
              </Button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-600">Points Amount *</label>
              <Input
                type="number"
                min={1}
                required
                value={adjustPoints}
                onChange={(e) => setAdjustPoints(e.target.value)}
                placeholder="e.g. 500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-600">Audit / Customer Reason Note</label>
              <Input
                value={adjustNote}
                onChange={(e) => setAdjustNote(e.target.value)}
                placeholder="e.g. VIP goodwill bonus / Store anniversary gift"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setAdjustTargetUser(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isAdjusting} className="bg-neutral-900 text-white hover:bg-neutral-800">
                {isAdjusting ? "Updating..." : "Confirm Adjustment"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Tier Override Modal */}
      <Dialog open={!!tierOverrideUser} onOpenChange={(open) => !open && setTierOverrideUser(null)}>
        <DialogContent className="max-w-[calc(100%-1rem)] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-600" />
              VIP Tier Override
            </DialogTitle>
            <DialogDescription className="text-xs">
              Manually assign or upgrade VIP membership tier for <strong>{tierOverrideUser?.name}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <label className={`p-3 border rounded-md cursor-pointer flex items-center justify-between transition-all ${selectedTierOverride === "GOLD" ? "border-amber-500 bg-amber-500/10 shadow-xs" : "border-neutral-200"}`}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="tierOverride"
                    checked={selectedTierOverride === "GOLD"}
                    onChange={() => setSelectedTierOverride("GOLD")}
                    className="accent-amber-600"
                  />
                  <div>
                    <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Gold Flagship VIP</p>
                    <p className="text-[11px] text-neutral-500">2x Multiplier · Free Shipping · Concierge Support</p>
                  </div>
                </div>
                <Crown className="w-4 h-4 text-amber-500" />
              </label>

              <label className={`p-3 border rounded-md cursor-pointer flex items-center justify-between transition-all ${selectedTierOverride === "SILVER" ? "border-slate-500 bg-slate-500/10 shadow-xs" : "border-neutral-200"}`}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="tierOverride"
                    checked={selectedTierOverride === "SILVER"}
                    onChange={() => setSelectedTierOverride("SILVER")}
                    className="accent-slate-600"
                  />
                  <div>
                    <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Silver Arc VIP</p>
                    <p className="text-[11px] text-neutral-500">1.5x Multiplier · Early Drop Access</p>
                  </div>
                </div>
                <Award className="w-4 h-4 text-slate-400" />
              </label>

              <label className={`p-3 border rounded-md cursor-pointer flex items-center justify-between transition-all ${selectedTierOverride === "MEMBER" ? "border-neutral-700 bg-neutral-100 dark:bg-neutral-800" : "border-neutral-200"}`}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="tierOverride"
                    checked={selectedTierOverride === "MEMBER"}
                    onChange={() => setSelectedTierOverride("MEMBER")}
                  />
                  <div>
                    <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Arc Member (Standard)</p>
                    <p className="text-[11px] text-neutral-500">1x Base Multiplier</p>
                  </div>
                </div>
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setTierOverrideUser(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmTierOverride}
                disabled={isOverridingTier}
                className="bg-neutral-900 text-white hover:bg-neutral-800"
              >
                {isOverridingTier ? "Saving..." : "Apply Tier Override"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
