"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { Home, Compass, ShoppingBag, Heart, User } from "lucide-react"
import { useCartStore } from "@/store/useCartStore"
import { useWishlistStore } from "@/store/useWishlistStore"

export default function MobileBottomNav() {
  const pathname = usePathname()
  const { items: cartItems, openCart } = useCartStore()
  const { items: wishlistItems } = useWishlistStore()

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0)
  const wishlistCount = wishlistItems.length

  // Hide on admin routes, checkout, and order completion pages
  if (
    !pathname ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/order/")
  ) {
    return null
  }

  // On Product Detail Pages (/shop/[slug]), hide standard nav to let PDP sticky buy bar take priority
  // Path format for PDP: /shop/some-product-slug (length of segments === 3)
  const segments = pathname.split("/").filter(Boolean)
  const isPdp = segments[0] === "shop" && segments.length === 2 && segments[1] !== "page"

  if (isPdp) {
    return null
  }

  const navItems = [
    {
      label: "Home",
      href: "/",
      icon: Home,
      isActive: pathname === "/",
    },
    {
      label: "Shop",
      href: "/shop",
      icon: Compass,
      isActive: pathname.startsWith("/shop") || pathname.startsWith("/category"),
    },
    {
      label: "Bag",
      onClick: () => openCart(),
      icon: ShoppingBag,
      badge: cartCount,
      isActive: false,
    },
    {
      label: "Wishlist",
      href: "/account/wishlist",
      icon: Heart,
      badge: wishlistCount,
      isActive: pathname === "/account/wishlist",
    },
    {
      label: "Account",
      href: "/account",
      icon: User,
      isActive: pathname.startsWith("/account") && pathname !== "/account/wishlist" || pathname === "/login",
    },
  ]

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-bindu-white/95 backdrop-blur-lg border-t border-bindu-border-grey shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="grid grid-cols-5 h-16 items-center px-1">
        {navItems.map((item, idx) => {
          const Icon = item.icon
          const content = (
            <div className="flex flex-col items-center justify-center py-1 relative group w-full">
              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-all duration-200 ${
                    item.isActive
                      ? "text-bindu-navy stroke-[2.4px] scale-110"
                      : "text-bindu-text-muted group-hover:text-bindu-navy stroke-[1.8px]"
                  }`}
                />
                {item.badge !== undefined && item.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 bg-bindu-orange text-white text-[9px] font-mono font-bold rounded-full flex items-center justify-center shadow-sm animate-in zoom-in-50 duration-200">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                ) : null}
              </div>
              <span
                className={`text-[10px] mt-1 font-medium tracking-tight transition-colors ${
                  item.isActive
                    ? "text-bindu-navy font-bold"
                    : "text-bindu-text-muted group-hover:text-bindu-navy"
                }`}
              >
                {item.label}
              </span>
              {item.isActive && (
                <span className="absolute -bottom-1 w-1 h-1 rounded-full bg-bindu-orange" />
              )}
            </div>
          )

          if (item.onClick) {
            return (
              <button
                key={item.label}
                onClick={item.onClick}
                type="button"
                className="flex flex-col items-center justify-center w-full h-full focus:outline-none"
              >
                {content}
              </button>
            )
          }

          return (
            <Link
              key={item.label}
              href={item.href!}
              className="flex flex-col items-center justify-center w-full h-full focus:outline-none"
            >
              {content}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
