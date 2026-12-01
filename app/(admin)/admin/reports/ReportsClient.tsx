"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts"

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#A28DFF']

export function ReportsClient() {
  const [range, setRange] = useState("30")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [range])

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/reports?range=${range}`)
      const json = await res.json()
      setData(json)
    } catch (error) {
      console.error("Error fetching reports", error)
    } finally {
      setLoading(false)
    }
  }

  const handleExportCSV = () => {
    if (!data?.exportData) return

    const headers = ["OrderNumber", "Date", "Status", "PaymentMethod", "PaymentStatus", "Total"]
    const csvContent = [
      headers.join(","),
      ...data.exportData.map((row: any) => [
        row.OrderNumber,
        new Date(row.Date).toISOString(),
        row.Status,
        row.PaymentMethod,
        row.PaymentStatus,
        row.Total
      ].join(","))
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.setAttribute("download", `orders_export_${range}d.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) {
    return <div className="p-8 text-center">Loading reports...</div>
  }

  if (!data) {
    return <div className="p-8 text-center text-red-500">Failed to load reports.</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <Select value={range} onValueChange={(val) => setRange(val || "30")}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Date Range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="7">Last 7 Days</SelectItem>
            <SelectItem value="30">Last 30 Days</SelectItem>
            <SelectItem value="all">All Time</SelectItem>
          </SelectContent>
        </Select>

        <Button onClick={handleExportCSV}>Export CSV</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="min-w-0">
          <CardHeader className="flex flex-wrap gap-2 flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">৳{Math.round(data.summary.totalRevenue).toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader className="flex flex-wrap gap-2 flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivered orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.summary.totalOrders}</div>
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader className="flex flex-wrap gap-2 flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Order Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">৳{Math.round(data.summary.averageOrderValue).toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card className="min-w-0">
          <CardHeader className="flex flex-wrap gap-2 flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Customers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.summary.newCustomers}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>How these numbers add up</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="py-2 pr-4">Group</th>
                  <th className="py-2 pr-4 text-right">Orders</th>
                  <th className="py-2 pr-4 text-right">Item value</th>
                  <th className="py-2">Counts as sales?</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {[
                  ["Orders placed", data.breakdown.placed, "—"],
                  ["Delivered", data.breakdown.delivered, "Yes — items minus discount"],
                  ["Partial delivery · settled", data.breakdown.partialSettled, "Only the items the customer kept"],
                  ["Partial delivery · needs review", data.breakdown.partialReview, "Only cash collected minus delivery charge, once known"],
                  ["Pipeline (pending → shipped)", data.breakdown.pipeline, "No — not delivered yet"],
                  ["Cancelled", data.breakdown.cancelled, "No"],
                  ["Returned", data.breakdown.returned, "No"],
                ].map(([label, line, note]: any) => (
                  <tr key={label}>
                    <td className="py-2 pr-4 font-medium">{label}</td>
                    <td className="py-2 pr-4 text-right">{line.count.toLocaleString()}</td>
                    <td className="py-2 pr-4 text-right">৳{Math.round(line.value).toLocaleString()}</td>
                    <td className="py-2 text-muted-foreground">{note}</td>
                  </tr>
                ))}
                <tr className="font-bold">
                  <td className="py-2 pr-4">Net Sales</td>
                  <td className="py-2 pr-4 text-right">{data.breakdown.salesOrders.toLocaleString()}</td>
                  <td className="py-2 pr-4 text-right">৳{Math.round(data.breakdown.netSales).toLocaleString()}</td>
                  <td className="py-2 text-muted-foreground">Delivered + settled partials (no delivery charge)</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground mt-3">{data.note}</p>
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Profit &amp; Loss</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-5">
            <div>
              <p className="text-sm text-muted-foreground">Net Sales</p>
              <p className="text-2xl font-bold">৳{Math.round(data.pnl.revenue).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Cost of Goods (COGS)</p>
              <p className="text-2xl font-bold text-red-600">-৳{Math.round(data.pnl.cogs).toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Courier fees (Steadfast)</p>
              <p className="text-2xl font-bold text-red-600">-৳{Math.round(data.pnl.courierFees).toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">
                {data.pnl.courierAvailable
                  ? `From ${data.pnl.courierPayouts} Steadfast payout(s) in this period`
                  : "Steadfast payouts unavailable (check credentials in Settings)"}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Expenses</p>
              <p className="text-2xl font-bold text-red-600">-৳{data.pnl.expenses.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Net Profit</p>
              <p className={`text-2xl font-bold ${data.pnl.netProfit >= 0 ? "text-green-600" : "text-red-600"}`}>
                ৳{Math.round(data.pnl.netProfit).toLocaleString()}
              </p>
            </div>
          </div>
          {data.pnl.expensesByCategory.length > 0 && (
            <div className="mt-6 pt-6 border-t">
              <p className="text-sm font-medium mb-3">Expenses by Category</p>
              <div className="flex flex-wrap gap-3">
                {data.pnl.expensesByCategory.map((c: any) => (
                  <div key={c.name} className="px-3 py-2 rounded-md bg-muted text-sm">
                    <span className="text-muted-foreground">{c.name}:</span>{" "}
                    <span className="font-bold">৳{c.value.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground mt-4">
            Net profit = Net Sales − COGS − courier fees − expenses. COGS is the cost price of the units delivered. Courier fees
            are what Steadfast kept from payouts. This is a simplified view, not formal accounting.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="min-w-0 col-span-1">
          <CardHeader>
            <CardTitle>Daily Revenue</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.revenueData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#8884d8" activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="min-w-0 col-span-1">
          <CardHeader>
            <CardTitle>Order Status</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.statusData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="min-w-0 col-span-1">
          <CardHeader>
            <CardTitle>Payment Methods</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.paymentData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label
                >
                  {data.paymentData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="min-w-0 col-span-1">
          <CardHeader>
            <CardTitle>Sales by Division</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.salesByDivision} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(v) => `৳${(v/1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="division" width={80} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: any) => `৳${Number(v).toLocaleString()}`} />
                <Bar dataKey="revenue" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="min-w-0 col-span-2">
          <CardHeader>
            <CardTitle>Top 10 Products</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product Name</TableHead>
                  <TableHead className="text-right">Units Sold</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.topProducts.map((p: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="text-right">{p.units}</TableCell>
                    <TableCell className="text-right">৳{p.revenue.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
