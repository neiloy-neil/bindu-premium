import Link from "next/link"
import prisma from "@/lib/prisma"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import PageHeader from "@/components/admin/PageHeader"
import { FilterTabs } from "@/components/admin/FilterTabs"
import AdminPagination from "@/components/admin/AdminPagination"
import StockAlertActions, { NotifyAllButton } from "./StockAlertActions"

export const dynamic = "force-dynamic"

const PAGE_SIZE = 25

export default async function StockAlertsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>
}) {
  const params = await searchParams
  const status = params.status === "notified" ? "notified" : "pending"
  const page = Math.max(1, parseInt(params.page || "1"))
  const where = { notified: status === "notified" }

  const [alerts, total, pendingCount, notifiedCount, inStockPending] = await Promise.all([
    prisma.stockAlert
      .findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: { variant: { include: { product: { select: { id: true, name: true } } } } },
      })
      .catch(() => []),
    prisma.stockAlert.count({ where }).catch(() => 0),
    prisma.stockAlert.count({ where: { notified: false } }).catch(() => 0),
    prisma.stockAlert.count({ where: { notified: true } }).catch(() => 0),
    prisma.stockAlert.findMany({ where: { notified: false, variant: { stock: { gt: 0 } } }, select: { id: true } }).catch(() => []),
  ])

  const tabs = [
    { label: "Waiting for stock", value: "pending", href: "/admin/stock-alerts", count: pendingCount },
    { label: "Notified", value: "notified", href: "/admin/stock-alerts?status=notified", count: notifiedCount },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Back-in-Stock Alerts"
        description="Customers waiting to be emailed when a size or colour is available again."
        actions={status === "pending" ? <NotifyAllButton ids={inStockPending.map((a) => a.id)} /> : undefined}
      />
      <FilterTabs tabs={tabs} activeValue={status} />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="hidden sm:table-cell">Customer email</TableHead>
                <TableHead className="hidden md:table-cell">Requested</TableHead>
                <TableHead className="hidden sm:table-cell">Stock now</TableHead>
                <TableHead className="text-right">{status === "pending" ? "Actions" : "Status"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    {status === "pending" ? "No customers are waiting for stock." : "No alerts have been sent yet."}
                  </TableCell>
                </TableRow>
              )}
              {alerts.map((a) => {
                const stock = a.variant?.stock ?? 0
                return (
                  <TableRow key={a.id}>
                    <TableCell>
                      {a.variant?.product ? (
                        <Link href={`/admin/products/${a.variant.product.id}`} className="font-medium text-bindu-navy hover:text-bindu-orange transition-colors">
                          {a.variant.product.name}
                        </Link>
                      ) : (
                        <span className="font-medium">Unknown product</span>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {a.variant?.size} / {a.variant?.color}
                        {a.variant?.sku ? ` · ${a.variant.sku}` : ""}
                      </p>
                      <p className="sm:hidden text-xs text-muted-foreground break-all">{a.email} · {stock > 0 ? `${stock} in stock` : "out of stock"}</p>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{a.email}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">
                      {a.createdAt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {stock > 0 ? (
                        <Badge variant="outline" className="border-bindu-success text-bindu-success">{stock} in stock</Badge>
                      ) : (
                        <Badge variant="secondary">Out of stock</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {status === "pending" ? (
                        <StockAlertActions alertId={a.id} email={a.email} inStock={stock > 0} />
                      ) : (
                        <Badge variant="secondary">Notified</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <AdminPagination page={page} totalPages={Math.ceil(total / PAGE_SIZE)} basePath="/admin/stock-alerts" />
        </CardContent>
      </Card>
    </div>
  )
}
