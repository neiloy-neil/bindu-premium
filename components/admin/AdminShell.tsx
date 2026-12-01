"use client"

import { useEffect, useState } from "react"
import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { cn } from "@/lib/utils"

const STORAGE_KEY = "admin_sidebar_collapsed"

/**
 * Admin frame with a collapsible desktop sidebar (remembered per browser). The sidebar content and top bar
 * come from the server layout; on phones the sidebar lives in the top bar's menu, so nothing changes there.
 */
export default function AdminShell({ sidebar, children }: { sidebar: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "1")
    } catch { /* storage blocked: stay expanded */ }
  }, [])

  const toggle = () =>
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(STORAGE_KEY, next ? "1" : "0")
      } catch { /* ignore */ }
      return next
    })

  return (
    <div className="flex h-screen w-full overflow-hidden bg-bindu-light-grey">
      <aside
        className={cn(
          "hidden md:flex shrink-0 flex-col bg-bindu-navy text-white overflow-hidden transition-[width] duration-200 ease-out",
          collapsed ? "w-0" : "w-[240px] lg:w-[260px]"
        )}
        aria-hidden={collapsed}
      >
        {sidebar}
      </aside>

      <div className="relative flex flex-1 flex-col min-w-0 overflow-hidden">
        <button
          type="button"
          onClick={toggle}
          title={collapsed ? "Show sidebar" : "Hide sidebar"}
          aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
          className="hidden md:flex absolute left-0 top-[76px] z-30 h-9 w-5 items-center justify-center rounded-r-md border border-l-0 bg-white text-bindu-navy shadow-sm hover:bg-bindu-light-grey"
        >
          {collapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
        </button>
        {children}
      </div>
    </div>
  )
}
