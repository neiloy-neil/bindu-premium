import { cn } from "@/lib/utils"

/** Pulsing placeholder block shown while data loads. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-neutral-200/80", className)} {...props} />
}
