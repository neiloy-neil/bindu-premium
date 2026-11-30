"use client"
import { fbqSafe } from "@/lib/analytics"

import { usePathname, useSearchParams } from "next/navigation"
import { useEffect } from "react"

export default function MetaPixelTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    fbqSafe("track", "PageView")
  }, [pathname, searchParams])

  return null
}
