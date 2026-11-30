export type NavLink = { label: string; href: string; accent?: boolean }
export type NavColumn = { title: string; href: string; links: NavLink[] }

export const SHOP_COLUMNS: NavColumn[] = [
  {
    title: "Panjabi",
    href: "/panjabi",
    links: [
      { label: "All Panjabi", href: "/panjabi" },
      { label: "New Arrivals", href: "/shop?category=panjabi&sort=new" },
      { label: "Best Sellers", href: "/shop?category=panjabi&sort=best-selling" },
      { label: "Sale", href: "/shop?category=panjabi&sale=true", accent: true },
    ],
  },
  {
    title: "Polo",
    href: "/polo",
    links: [
      { label: "All Polo", href: "/polo" },
      { label: "New Arrivals", href: "/shop?category=polo&sort=new" },
      { label: "Best Sellers", href: "/shop?category=polo&sort=best-selling" },
      { label: "Sale", href: "/shop?category=polo&sale=true", accent: true },
    ],
  },
  {
    title: "T-Shirts",
    href: "/t-shirts",
    links: [
      { label: "All T-Shirts", href: "/t-shirts" },
      { label: "New Arrivals", href: "/shop?category=t-shirts&sort=new" },
      { label: "Best Sellers", href: "/shop?category=t-shirts&sort=best-selling" },
      { label: "Sale", href: "/shop?category=t-shirts&sale=true", accent: true },
    ],
  },
  {
    title: "Shirts",
    href: "/shirts",
    links: [
      { label: "All Shirts", href: "/shirts" },
      { label: "Formal", href: "/shirts/formal" },
      { label: "Casual", href: "/shirts/casual" },
      { label: "Full Sleeve", href: "/shirts/full-sleeve" },
      { label: "Half Sleeve", href: "/shirts/half-sleeve" },
    ],
  },
  {
    title: "Discover",
    href: "/shop",
    links: [
      { label: "Accessories", href: "/accessories" },
      { label: "Eid Collection", href: "/collections/eid" },
      { label: "Best Sellers", href: "/best-sellers" },
      { label: "Campaigns", href: "/campaigns" },
      { label: "Lookbook", href: "/lookbook" },
    ],
  },
]

export const MOBILE_SECONDARY: NavLink[] = [
  { label: "Membership", href: "/membership" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Account", href: "/login" },
]
