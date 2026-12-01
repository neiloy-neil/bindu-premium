import { Skeleton } from "@/components/ui/skeleton"

const wrap = "bg-bindu-light-grey min-h-screen pt-28 pb-24 px-4"

/** Grid of product cards (shop, category, collections, winter, offers...). */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="aspect-[3/4] w-full rounded-none" />
          <Skeleton className="h-3.5 w-3/4" />
          <Skeleton className="h-3.5 w-1/3" />
        </div>
      ))}
    </div>
  )
}

export function ShopPageSkeleton() {
  return (
    <div className={wrap} role="status" aria-live="polite" aria-label="Loading products">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="space-y-3 text-center">
          <Skeleton className="mx-auto h-9 w-56" />
          <Skeleton className="mx-auto h-4 w-80 max-w-full" />
        </div>
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-24 shrink-0 rounded-full" />
          ))}
        </div>
        <ProductGridSkeleton />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}

export function ProductPageSkeleton() {
  return (
    <div className={wrap} role="status" aria-live="polite" aria-label="Loading product">
      <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2">
        <div className="space-y-3">
          <Skeleton className="aspect-[4/5] w-full rounded-none" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-16 w-16 rounded-none" />
            ))}
          </div>
        </div>
        <div className="space-y-5">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-16 w-full" />
          <div className="flex gap-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-11 w-14" />
            ))}
          </div>
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}

/** Cart / checkout: line items + summary. */
export function CheckoutSkeleton() {
  return (
    <div className={wrap} role="status" aria-live="polite" aria-label="Loading">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex gap-4 bg-white p-4">
              <Skeleton className="h-24 w-20 rounded-none" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3.5 w-1/3" />
                <Skeleton className="h-3.5 w-1/4" />
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-3 bg-white p-5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}

/** Account / orders / tracking: heading + list rows. */
export function ListPageSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className={wrap} role="status" aria-live="polite" aria-label="Loading">
      <div className="mx-auto max-w-4xl space-y-5">
        <Skeleton className="h-8 w-56" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="space-y-3 bg-white p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3.5 w-1/2" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}

/** Editorial / content pages. */
export function ContentPageSkeleton() {
  return (
    <div className={wrap} role="status" aria-live="polite" aria-label="Loading">
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="mx-auto h-9 w-64" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
        <Skeleton className="h-4 w-2/3" />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}
