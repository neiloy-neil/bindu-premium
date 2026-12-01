"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"

const keyOf = (loc: Location) => loc.pathname + loc.search

/**
 * Next.js keeps the old page's scroll position until the next page has loaded, so on slower pages
 * a new page looks "scrolled down". This jumps to the top the moment an internal link to another
 * page is clicked, and again when the route changes.
 *
 * Because that would also wipe the browser's own memory of where you were, scroll positions are
 * remembered here and restored on Back/Forward. Same-page links (filters, pagination, #anchors)
 * do not scroll.
 */
export default function ScrollReset() {
  const pathname = usePathname()
  const isFirstRender = useRef(true)
  const positions = useRef<Map<string, number>>(new Map())
  const restoreTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const fromHistory = useRef(false)

  useEffect(() => {
    const previous = window.history.scrollRestoration
    window.history.scrollRestoration = "manual"

    const stopRestore = () => {
      if (restoreTimer.current) clearInterval(restoreTimer.current)
      restoreTimer.current = null
    }

    const restore = (target: number) => {
      stopRestore()
      const started = Date.now()
      const attempt = () => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight
        if (maxScroll >= target || Date.now() - started > 2500) {
          window.scrollTo({ top: Math.min(target, Math.max(0, maxScroll)), left: 0, behavior: "instant" as ScrollBehavior })
          stopRestore()
          return true
        }
        return false
      }
      if (!attempt()) restoreTimer.current = setInterval(attempt, 80)
    }

    const onPop = () => {
      fromHistory.current = true
      restore(positions.current.get(keyOf(window.location)) ?? 0)
    }

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const anchor = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.target && anchor.target !== "_self") return
      if (anchor.hasAttribute("download")) return
      let url: URL
      try {
        url = new URL(anchor.href, window.location.href)
      } catch {
        return
      }
      if (url.origin !== window.location.origin) return
      // remember where we were so Back can return here
      positions.current.set(keyOf(window.location), window.scrollY)
      if (url.pathname === window.location.pathname) return // same page: filters, pagination, anchors
      stopRestore()
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior })
    }

    window.addEventListener("popstate", onPop)
    document.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("popstate", onPop)
      document.removeEventListener("click", onClick, true)
      stopRestore()
      window.history.scrollRestoration = previous
    }
  }, [])

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    if (fromHistory.current) {
      fromHistory.current = false
      return
    }
    if (window.location.hash) return
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior })
  }, [pathname])

  return null
}
