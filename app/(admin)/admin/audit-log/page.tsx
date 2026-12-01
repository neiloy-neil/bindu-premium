import prisma from "@/lib/prisma"
import { requireAdmin } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import PageHeader from "@/components/admin/PageHeader"

export const dynamic = "force-dynamic"

const PAGE_SIZE = 50

type SP = { entity?: string; actor?: string; action?: string; from?: string; to?: string; q?: string; page?: string }

export default async function AuditLogPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await requireAdmin()
  if (!session) redirect("/login")
  const sp = await searchParams
  const { entity = "", actor = "", action = "", from = "", to = "", q = "" } = sp
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1)

  const createdAt: { gte?: Date; lte?: Date } = {}
  if (from && !isNaN(Date.parse(from))) createdAt.gte = new Date(`${from}T00:00:00`)
  if (to && !isNaN(Date.parse(to))) createdAt.lte = new Date(`${to}T23:59:59.999`)

  const where = {
    ...(entity ? { entityType: entity } : {}),
    ...(action ? { action } : {}),
    ...(actor ? { actorEmail: { contains: actor, mode: "insensitive" as const } } : {}),
    ...(q ? { OR: [{ action: { contains: q, mode: "insensitive" as const } }, { entityId: { contains: q } }] } : {}),
    ...(createdAt.gte || createdAt.lte ? { createdAt } : {}),
  }

  const [logs, total, entityRows, actionRows] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ distinct: ["entityType"], select: { entityType: true }, orderBy: { entityType: "asc" } }),
    prisma.auditLog.findMany({ distinct: ["action"], select: { action: true }, orderBy: { action: "asc" } }),
  ])
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const ACTION_COLORS: Record<string, string> = {
    "order.created": "bg-green-100 text-green-800",
    "order.status_changed": "bg-blue-100 text-blue-800",
    "return.status_changed": "bg-orange-100 text-orange-800",
    "product.updated": "bg-purple-100 text-purple-800",
    "settings.updated": "bg-gray-100 text-gray-800",
  }

  const pageHref = (p: number) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries({ entity, actor, action, from, to, q })) if (v) params.set(k, v)
    if (p > 1) params.set("page", String(p))
    const qs = params.toString()
    return `/admin/audit-log${qs ? `?${qs}` : ""}`
  }

  const field = "h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
  const hasFilters = !!(entity || actor || action || from || to || q)

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <PageHeader title="Audit Log" description={`Full trail of system and admin actions. ${total.toLocaleString()} matching ${total === 1 ? "entry" : "entries"}.`} />

      <form method="get" className="grid grid-cols-1 gap-2 rounded-md border bg-white p-3 sm:grid-cols-2 lg:grid-cols-4">
        <input name="q" defaultValue={q} placeholder="Search action or ID" className={field} />
        <input name="actor" defaultValue={actor} placeholder="Actor email" className={field} />
        <select name="action" defaultValue={action} className={field}>
          <option value="">All actions</option>
          {actionRows.map((r) => <option key={r.action} value={r.action}>{r.action}</option>)}
        </select>
        <select name="entity" defaultValue={entity} className={field}>
          <option value="">All entity types</option>
          {entityRows.map((r) => <option key={r.entityType} value={r.entityType}>{r.entityType}</option>)}
        </select>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">From
          <input type="date" name="from" defaultValue={from} className={field} />
        </label>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">To
          <input type="date" name="to" defaultValue={to} className={field} />
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" size="sm">Apply filters</Button>
          {hasFilters && (
            <Link href="/admin/audit-log"><Button type="button" size="sm" variant="outline">Clear</Button></Link>
          )}
        </div>
      </form>

      <div className="rounded-md border bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/30">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">When</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actor</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Action</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">Entity</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">ID</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {logs.length === 0 && (
              <tr><td colSpan={5} className="text-center text-muted-foreground py-8">No audit entries found</td></tr>
            )}
            {logs.map(log => (
              <tr key={log.id} className="hover:bg-muted/10">
                <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium">{log.actorEmail || "System"}</span>
                  {log.actorRole && <span className="ml-1.5 text-xs text-muted-foreground">({log.actorRole})</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${ACTION_COLORS[log.action] || "bg-gray-100 text-gray-700"}`}>
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{log.entityType}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground hidden md:table-cell">{log.entityId?.slice(0, 8)}…</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            {page > 1 && <Link href={pageHref(page - 1)}><Button size="sm" variant="outline">Previous</Button></Link>}
            {page < totalPages && <Link href={pageHref(page + 1)}><Button size="sm" variant="outline">Next</Button></Link>}
          </div>
        </div>
      )}
    </div>
  )
}
