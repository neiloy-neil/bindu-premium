export type OutletKind = "retail" | "wholesale"

export type Outlet = {
  slug: string
  name: string
  city: string
  kind: OutletKind
  address: string
  detail?: string
}

export const OUTLETS: Outlet[] = [
  {
    slug: "aziz-1",
    name: "Aziz Super Market (1)",
    city: "Dhaka",
    kind: "wholesale",
    address: "Room 89/90, 1st Floor, Aziz Super Market, Shahbag, Dhaka",
    detail: "Wholesale",
  },
  {
    slug: "aziz-2",
    name: "Aziz Super Market (2)",
    city: "Dhaka",
    kind: "wholesale",
    address: "Room 71/A, 1st Floor, Aziz Super Market, Shahbag, Dhaka",
    detail: "Wholesale",
  },
  {
    slug: "aziz-3",
    name: "Aziz Super Market (3)",
    city: "Dhaka",
    kind: "wholesale",
    address: "2nd Floor, Aziz Super Market, Shahbag, Dhaka",
    detail: "Wholesale",
  },
  {
    slug: "sylhet-dargah-gate",
    name: "Dargah Gate",
    city: "Sylhet",
    kind: "retail",
    address: "East Dargah Gate, Amborkhana Road, Sylhet",
  },
  {
    slug: "sylhet-lamabazar",
    name: "Lamabazar",
    city: "Sylhet",
    kind: "retail",
    address: "Lamabazar Point, Sylhet",
  },
  {
    slug: "coxs-bazar-cox-city",
    name: "Cox City Supermarket",
    city: "Cox's Bazar",
    kind: "retail",
    address: "Cox City Supermarket, Lal Dighir Par, Cox's Bazar",
    detail: "Outlet 1 & 2",
  },
  {
    slug: "jessore-rn-road",
    name: "RN Road",
    city: "Jessore",
    kind: "retail",
    address: "RN Road, Chowrasta, Jessore",
  },
  {
    slug: "noakhali-hr-city",
    name: "HR City Shopping Complex",
    city: "Noakhali",
    kind: "retail",
    address: "HR City Shopping Complex, Zero Point, Basurhat, Companiganj, Noakhali",
  },
  {
    slug: "barisal-bogra-road",
    name: "Bogra Road",
    city: "Barisal",
    kind: "retail",
    address: "In front of Oxford Mission Church, Bogra Road, Barisal",
  },
  {
    slug: "teknaf-zam-zam-tower",
    name: "Zam Zam Tower",
    city: "Teknaf",
    kind: "retail",
    address: "Zam Zam Tower, Lama Bazar, Teknaf",
  },
]

export const RETAIL_OUTLETS = OUTLETS.filter((o) => o.kind === "retail")
export const WHOLESALE_OUTLETS = OUTLETS.filter((o) => o.kind === "wholesale")
export const RETAIL_CITIES = Array.from(new Set(RETAIL_OUTLETS.map((o) => o.city)))

export const getOutlet = (slug: string) => OUTLETS.find((o) => o.slug === slug)

export const mapsUrl = (o: Pick<Outlet, "name" | "address">) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.name}, ${o.address}, Bangladesh`)}`
