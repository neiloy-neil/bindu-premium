export type OutletKind = "retail" | "wholesale"

export type Outlet = {
  slug: string
  name: string
  district: string
  area?: string
  kind: OutletKind
  address: string
  phones: string[]
  detail?: string
}

export const OUTLETS: Outlet[] = [
  {
    slug: "dhaka-aziz-1",
    name: "Aziz Super Market (1)",
    district: "Dhaka",
    area: "Shahbag",
    kind: "wholesale",
    address: "Shop no 89/69/90, 1st Floor, Aziz Super Market, Shahbag, Dhaka",
    phones: ["01602024461"],
    detail: "Wholesale",
  },
  {
    slug: "dhaka-aziz-2",
    name: "Aziz Super Market (2)",
    district: "Dhaka",
    area: "Shahbag",
    kind: "wholesale",
    address: "Shop no 19/20/21, 2nd Floor, Aziz Super Market, Shahbag, Dhaka",
    phones: ["01602024462"],
    detail: "Wholesale",
  },
  {
    slug: "dhaka-aziz-3",
    name: "Aziz Super Market (3)",
    district: "Dhaka",
    area: "Shahbag",
    kind: "wholesale",
    address: "Shop no 77, Ground Floor, Aziz Super Market, Shahbag, Dhaka",
    phones: ["01602024463"],
    detail: "Wholesale",
  },
  {
    slug: "dhaka-city-plaza",
    name: "Dhaka City Plaza",
    district: "Dhaka",
    area: "Fulbaria",
    kind: "wholesale",
    address: "50 City Plaza, Fulbaria Super Market-2, Ground Floor, Fulbaria, Dhaka-1000",
    phones: ["01604561788"],
    detail: "Wholesale",
  },
  {
    slug: "sylhet-dargah-gate",
    name: "Dargah Gate",
    district: "Sylhet",
    area: "Amborkhana",
    kind: "retail",
    address: "East Dargahgate, Amborkhana Road, Sylhet",
    phones: ["01602024467"],
  },
  {
    slug: "sylhet-lamabazar",
    name: "Lamabazar",
    district: "Sylhet",
    area: "Zindabazar",
    kind: "retail",
    address: "Lamabazar Point, Zindabazar Road, Sylhet",
    phones: ["01602024466"],
  },
  {
    slug: "coxs-bazar-cox-city-1",
    name: "Cox City Super Market (1)",
    district: "Cox's Bazar",
    area: "Lal Dighir Par",
    kind: "retail",
    address: "Cox City Super Market, Lal Dighir Par, Cox's Bazar",
    phones: ["01602024464"],
  },
  {
    slug: "coxs-bazar-cox-city-2",
    name: "Cox City Super Market (2)",
    district: "Cox's Bazar",
    area: "Lal Dighir Par",
    kind: "retail",
    address: "Cox City Super Market, Lal Dighir Par, Cox's Bazar",
    phones: ["01602024465"],
  },
  {
    slug: "jessore-rn-road",
    name: "RN Road",
    district: "Jessore",
    area: "Chowrasta",
    kind: "retail",
    address: "RN Road, Chowrasta, Jessore (in front of Jessore Thana)",
    phones: ["01602024468"],
  },
  {
    slug: "noakhali-hr-city",
    name: "HR City Shopping Complex",
    district: "Noakhali",
    area: "Companiganj",
    kind: "retail",
    address: "HR City Shopping Complex, Zero Point, Basurhat, Companiganj, Noakhali",
    phones: ["01602024471"],
  },
  {
    slug: "teknaf-zam-zam-tower",
    name: "Zam Zam Tower",
    district: "Cox's Bazar",
    area: "Teknaf",
    kind: "retail",
    address: "Zam Zam Tower, Lama Bazar, Teknaf, Cox's Bazar",
    phones: ["01627438374"],
  },
  {
    slug: "barishal-bogra-road",
    name: "West Bogra Road",
    district: "Barishal",
    area: "Bogra Road",
    kind: "retail",
    address: "In front of Oxford Mission Church, West Bogra Road, Barishal",
    phones: ["01627438375"],
  },
  {
    slug: "narayanganj-mograpara",
    name: "Principal 100 Shopping Mall",
    district: "Narayanganj",
    area: "Mograpara, Sonargaon",
    kind: "retail",
    address: "Principal 100 Shopping Mall, 2nd Floor, Mograpara, Sonargaon",
    phones: ["01604561715"],
  },
]

export const RETAIL_OUTLETS = OUTLETS.filter((o) => o.kind === "retail")
export const WHOLESALE_OUTLETS = OUTLETS.filter((o) => o.kind === "wholesale")
export const RETAIL_DISTRICTS = Array.from(new Set(RETAIL_OUTLETS.map((o) => o.district)))
export const WHOLESALE_DISTRICTS = Array.from(new Set(WHOLESALE_OUTLETS.map((o) => o.district)))

export const getOutlet = (slug: string) => OUTLETS.find((o) => o.slug === slug)

export const mapsUrl = (o: Pick<Outlet, "name" | "address">) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.name}, ${o.address}, Bangladesh`)}`

/** 01602024461 -> +8801602024461 for tel: links */
export const telHref = (phone: string) => `tel:+880${phone.replace(/\D/g, "").replace(/^0/, "")}`
