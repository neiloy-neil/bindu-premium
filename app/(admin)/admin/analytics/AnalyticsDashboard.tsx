"use client"

import Link from "next/link"
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { AlertCircle, ArrowRight, ShoppingCart, TrendingUp, UserPlus, Users } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

interface Props {
  revenueByDay: { date: string; total: number }[]
  revenue7d: number
  revenue30d: number
  revenue90d: number
  aov: number
  orderCount30d: number
  newCustomers: number
  totalCustomers: number
  repeatCustomers: number
  funnelCounts: Record<string, number>
  topProductViews: { name: string; count: number }[]
  topProductCart: { name: string; count: number }[]
  topSearches: { query: string; count: number }[]
  zeroResultSearches: { query: string; count: number }[]
  ordersByStatus: { status: string; count: number }[]
  placed30d: number
  pipeline30d: number
}

// Brand palette values (see --color-bindu-* in globals.css); recharts needs literal colours.
const NAVY = "#071B3B"
const ORANGE = "#FF6A00"
const GREEN = "#16A34A"
const RED = "#E63946"
const GREY = "#6B7280"
const GRID = "#E5E7EB"

const STATUS: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Pending", color: "#FFB27A" },
  CONFIRMED: { label: "Confirmed", color: "#5C7AA8" },
  PACKED: { label: "Packed", color: "#2F4B7C" },
  SHIPPED: { label: "Shipped", color: NAVY },
  DELIVERED: { label: "Delivered", color: GREEN },
  PARTIALLY_DELIVERED: { label: "Partial delivery", color: "#14B8A6" },
  CANCELLED: { label: "Cancelled", color: RED },
  RETURNED: { label: "Returned", color: ORANGE },
}

const FUNNEL = [
  { key: "product_view", label: "Product views" },
  { key: "add_to_cart", label: "Add to cart" },
  { key: "checkout_start", label: "Checkout started" },
  { key: "checkout_complete", label: "Orders completed" },
]

const taka = (n: number) => `৳${n.toLocaleString()}`

function Kpi({ label, value, sub, icon: Icon }: { label: string; value: string; sub?: string; icon: React.ElementType }) {
  return (
    <Card className="min-w-0">
      <CardContent className="p-5">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-bindu-navy/5 text-bindu-navy">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
        <p className="text-2xl font-bold tracking-tight text-bindu-navy">{value}</p>
        <p className="mt-0.5 text-xs font-medium text-muted-foreground">{label}</p>
        {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  )
}

function Panel({ title, href, linkLabel, children }: { title: string; href?: string; linkLabel?: string; children: React.ReactNode }) {
  return (
    <Card className="min-w-0">
      <CardContent className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-bindu-navy">{title}</h2>
          {href && (
            <Link href={href} className="inline-flex items-center gap-1 text-xs font-medium text-bindu-orange hover:text-bindu-navy transition-colors">
              {linkLabel} <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          )}
        </div>
        {children}
      </CardContent>
    </Card>
  )
}

function RankList({ rows, color }: { rows: { label: string; count: number }[]; color: string }) {
  if (rows.length === 0) return <p className="text-xs text-muted-foreground">No data yet.</p>
  const max = rows[0].count || 1
  return (
    <ol className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={`${r.label}-${i}`} className="flex items-center gap-3">
          <span className="w-4 shrink-0 text-xs text-muted-foreground">{i + 1}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">{r.label}</p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-1.5 rounded-full" style={{ width: `${(r.count / max) * 100}%`, backgroundColor: color }} />
            </div>
          </div>
          <span className="shrink-0 text-xs font-bold text-muted-foreground">{r.count}</span>
        </li>
      ))}
    </ol>
  )
}

function RevenueTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-white px-3 py-2 text-xs shadow-md">
      <p className="mb-1 text-muted-foreground">{label}</p>
      <p className="font-bold text-bindu-navy">{taka(payload[0].value)}</p>
    </div>
  )
}

export default function AnalyticsDashboard(p: Props) {
  const funnelRows = FUNNEL.map((step, i) => {
    const count = p.funnelCounts[step.key] ?? 0
    const prev = i === 0 ? count : p.funnelCounts[FUNNEL[i - 1].key] ?? 0
    return { ...step, count, rate: i === 0 ? 100 : prev > 0 ? Math.round((count / prev) * 100) : 0 }
  })
  const funnelTop = funnelRows[0].count

  const pie = p.ordersByStatus
    .filter((o) => o.count > 0)
    .map((o) => ({ name: STATUS[o.status]?.label ?? o.status, value: o.count, fill: STATUS[o.status]?.color ?? GREY }))

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Net Sales (30 days)" value={taka(p.revenue30d)} sub={`${taka(p.revenue7d)} in the last 7 days`} icon={TrendingUp} />
        <Kpi label="Delivered orders (30 days)" value={String(p.orderCount30d)} sub={`Average ${taka(p.aov)} · ${p.placed30d} placed, ${p.pipeline30d} in pipeline`} icon={ShoppingCart} />
        <Kpi label="New customers (30 days)" value={String(p.newCustomers)} sub={`${p.totalCustomers.toLocaleString()} total`} icon={UserPlus} />
        <Kpi
          label="Repeat customers"
          value={String(p.repeatCustomers)}
          sub={p.totalCustomers > 0 ? `${Math.round((p.repeatCustomers / p.totalCustomers) * 100)}% of all customers` : undefined}
          icon={Users}
        />
      </div>

      <Card className="min-w-0">
        <CardContent className="p-5">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-bindu-navy">Revenue — last 30 days</h2>
              <p className="text-xs text-muted-foreground">Excludes cancelled, draft and exchange orders</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>7d: <strong className="text-bindu-navy">{taka(p.revenue7d)}</strong></span>
              <span>30d: <strong className="text-bindu-navy">{taka(p.revenue30d)}</strong></span>
              <span>90d: <strong className="text-bindu-navy">{taka(p.revenue90d)}</strong></span>
            </div>
          </div>
          {p.revenueByDay.every((d) => d.total === 0) ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">No revenue yet — orders will appear here.</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={p.revenueByDay} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={ORANGE} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={ORANGE} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: GREY }} tickLine={false} axisLine={false} interval={4} />
                <YAxis tick={{ fontSize: 10, fill: GREY }} tickLine={false} axisLine={false} tickFormatter={(v) => (v === 0 ? "৳0" : `৳${(v / 1000).toFixed(0)}k`)} />
                <Tooltip content={<RevenueTooltip />} />
                <Area type="monotone" dataKey="total" stroke={ORANGE} strokeWidth={2} fill="url(#revenueFill)" dot={false} activeDot={{ r: 4, fill: ORANGE }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Conversion funnel — 30 days" href="/admin/analytics/funnel" linkLabel="Full funnel">
          <div className="space-y-3">
            {funnelRows.map((step, i) => (
              <div key={step.key}>
                <div className="mb-1 flex flex-wrap gap-2 items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">{step.label}</span>
                  <span className="flex items-center gap-3">
                    {i > 0 && (
                      <span className={`text-xs font-semibold ${step.rate >= 50 ? "text-bindu-success" : step.rate >= 20 ? "text-bindu-orange" : "text-bindu-error"}`}>{step.rate}%</span>
                    )}
                    <span className="w-14 text-right text-sm font-bold text-bindu-navy">{step.count.toLocaleString()}</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-2 rounded-full bg-bindu-navy" style={{ width: funnelTop > 0 ? `${(step.count / funnelTop) * 100}%` : "0%", opacity: 1 - i * 0.18 }} />
                </div>
              </div>
            ))}
          </div>
          {funnelTop === 0 && <p className="mt-4 text-center text-xs text-muted-foreground">No funnel data yet.</p>}
        </Panel>

        <Panel title="Orders by status">
          {pie.length === 0 ? (
            <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">No orders yet.</div>
          ) : (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={190}>
                <PieChart>
                  <Pie data={pie} dataKey="value" cx="50%" cy="50%" innerRadius={45} outerRadius={78} paddingAngle={2}>
                    {pie.map((e) => (
                      <Cell key={e.name} fill={e.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <ul className="flex-1 space-y-1.5">
                {pie.map((e) => (
                  <li key={e.name} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: e.fill }} />
                    <span className="flex-1 text-xs text-muted-foreground">{e.name}</span>
                    <span className="text-xs font-semibold text-bindu-navy">{e.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Top products by views (30d)" href="/admin/analytics/products" linkLabel="Product analytics">
          <RankList rows={p.topProductViews.map((r) => ({ label: r.name, count: r.count }))} color={NAVY} />
        </Panel>
        <Panel title="Top products by add to cart (30d)" href="/admin/analytics/products" linkLabel="Product analytics">
          <RankList rows={p.topProductCart.map((r) => ({ label: r.name, count: r.count }))} color={ORANGE} />
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Top search queries (all time)" href="/admin/analytics/search" linkLabel="Search analytics">
          <RankList rows={p.topSearches.map((r) => ({ label: r.query, count: r.count }))} color={NAVY} />
        </Panel>
        <Card className="min-w-0">
          <CardContent className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-bindu-error" aria-hidden="true" />
              <h2 className="text-sm font-bold text-bindu-navy">Searches with no results (30d)</h2>
            </div>
            {p.zeroResultSearches.length === 0 ? (
              <p className="text-xs text-muted-foreground">No empty searches — customers are finding what they want.</p>
            ) : (
              <>
                <ul>
                  {p.zeroResultSearches.map((s) => (
                    <li key={s.query} className="flex flex-wrap gap-2 items-center justify-between border-b py-1.5 last:border-0">
                      <span className="flex-1 truncate text-xs">{s.query}</span>
                      <span className="ml-4 shrink-0 text-xs font-semibold text-bindu-error">{s.count}×</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] text-muted-foreground">Customers searched for these and found nothing — consider adding products or tags.</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
