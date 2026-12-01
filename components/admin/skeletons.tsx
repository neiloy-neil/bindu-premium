import { Skeleton } from "@/components/ui/skeleton"

/** Page title + action buttons placeholder. */
export function HeaderSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-3.5 w-64 max-w-full" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-9 w-28" />
        <Skeleton className="h-9 w-28" />
      </div>
    </div>
  )
}

/** Row of KPI cards. */
export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-2xl border bg-white p-4 space-y-3">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-3 w-32" />
        </div>
      ))}
    </div>
  )
}

/** Filter bar + table rows. */
export function TableSkeleton({ rows = 8, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="rounded-2xl border bg-white overflow-hidden">
      <div className="flex gap-2 border-b p-3">
        <Skeleton className="h-9 w-56 max-w-full" />
        <Skeleton className="h-9 w-28" />
      </div>
      <div className="divide-y">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="flex items-center gap-4 p-3">
            {Array.from({ length: cols }, (_, c) => (
              <Skeleton key={c} className={c === 0 ? "h-4 w-32" : "h-4 flex-1"} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Chart card. */
export function ChartSkeleton({ height = 260 }: { height?: number }) {
  return (
    <div className="rounded-2xl border bg-white p-4 space-y-4">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="w-full" style={{ height }} />
    </div>
  )
}

/** Full page: header, KPI cards, chart + table. Used as the default admin loading state. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-live="polite" aria-label="Loading">
      <HeaderSkeleton />
      <StatCardsSkeleton count={4} />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartSkeleton />
        <TableSkeleton rows={5} cols={3} />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}

export function ListPageSkeleton({ stats = true }: { stats?: boolean }) {
  return (
    <div className="space-y-4" role="status" aria-live="polite" aria-label="Loading">
      <HeaderSkeleton />
      {stats && <StatCardsSkeleton count={4} />}
      <TableSkeleton />
      <span className="sr-only">Loading</span>
    </div>
  )
}

export function ReportPageSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-live="polite" aria-label="Loading">
      <HeaderSkeleton />
      <StatCardsSkeleton count={4} />
      <ChartSkeleton height={220} />
      <div className="grid gap-4 md:grid-cols-2">
        <ChartSkeleton height={200} />
        <ChartSkeleton height={200} />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}
