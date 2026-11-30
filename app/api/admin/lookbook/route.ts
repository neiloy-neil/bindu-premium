import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { auth } from "@/lib/auth"

export const DEFAULT_LOOKS = [
  {
    id: "look-heritage-royal",
    title: "The Royal Midnight Ensemble",
    subtitle: "Signature Navy Jacquard with Crisp White Pyjama",
    capsule: "Heritage Capsule",
    bundleDiscountPct: 10,
    isActive: true,
    image: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?q=80&w=1600&auto=format&fit=crop",
    description: "A tailored midnight navy panjabi paired with tailored white cotton trousers, delivering unmatched festive refinement.",
    items: [
      {
        id: "prod-panjabi-01",
        name: "Minimalist Jacquard Panjabi (Navy)",
        category: "Panjabi",
        price: 4950,
        fabric: "100% Combed Jacquard Cotton",
        image: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?q=80&w=800&auto=format&fit=crop",
        pinX: 48,
        pinY: 38,
        sizes: ["38", "40", "42", "44"],
        available: true,
      },
      {
        id: "prod-trouser-01",
        name: "Tailored Crisp White Pyjama",
        category: "Bottoms",
        price: 1850,
        fabric: "100% Mercerized Egyptian Cotton",
        image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=800&auto=format&fit=crop",
        pinX: 52,
        pinY: 78,
        sizes: ["38", "40", "42", "44"],
        available: true,
      },
    ],
  },
  {
    id: "look-everyday-polo",
    title: "The Executive Minimalist",
    subtitle: "Mercerized Pique Polo with Charcoal Chinos",
    capsule: "Everyday Luxury",
    bundleDiscountPct: 10,
    isActive: true,
    image: "https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?q=80&w=1600&auto=format&fit=crop",
    description: "Refined business-casual styling engineered with silky mercerized cotton polo and tapered flex chinos.",
    items: [
      {
        id: "prod-polo-01",
        name: "Silk-Touch Mercerized Polo (Black)",
        category: "Polos",
        price: 2450,
        fabric: "100% Double-Mercerized 220 GSM Cotton",
        image: "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?q=80&w=800&auto=format&fit=crop",
        pinX: 46,
        pinY: 42,
        sizes: ["S", "M", "L", "XL", "XXL"],
        available: true,
      },
      {
        id: "prod-chino-01",
        name: "Tapered Stretch Chino (Charcoal)",
        category: "Bottoms",
        price: 2850,
        fabric: "98% Cotton / 2% Elastane Flex Weave",
        image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?q=80&w=800&auto=format&fit=crop",
        pinX: 54,
        pinY: 82,
        sizes: ["30", "32", "34", "36"],
        available: true,
      },
    ],
  },
  {
    id: "look-urban-street",
    title: "The Oversized Monochrome",
    subtitle: "Heavyweight Boxy Tee with Relaxed Cargo Trouser",
    capsule: "Urban Drops",
    bundleDiscountPct: 10,
    isActive: true,
    image: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?q=80&w=1600&auto=format&fit=crop",
    description: "Contemporary streetwear silhouette with drop shoulders, clean typography and durable tactical cargo details.",
    items: [
      {
        id: "prod-tee-01",
        name: "Boxy Heavyweight Tee 280 GSM (Off-White)",
        category: "T-Shirts",
        price: 1650,
        fabric: "280 GSM Compact Heavy Cotton",
        image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=800&auto=format&fit=crop",
        pinX: 47,
        pinY: 36,
        sizes: ["S", "M", "L", "XL"],
        available: true,
      },
      {
        id: "prod-cargo-01",
        name: "Minimalist Utility Cargo (Olive)",
        category: "Bottoms",
        price: 3200,
        fabric: "Heavyweight Cotton Ripstop",
        image: "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?q=80&w=800&auto=format&fit=crop",
        pinX: 53,
        pinY: 80,
        sizes: ["30", "32", "34", "36"],
        available: true,
      },
    ],
  },
]

export async function GET() {
  try {
    const [setting, products] = await Promise.all([
      prisma.setting.findUnique({ where: { key: "curated_lookbooks" } }).catch(() => null),
      prisma.product.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          images: { select: { url: true }, take: 1 },
          category: { select: { name: true } },
          variants: { select: { id: true, size: true, color: true, stock: true } },
        },
        take: 50,
        orderBy: { createdAt: "desc" },
      }).catch(() => []),
    ])

    let looks = DEFAULT_LOOKS
    if (setting?.value) {
      try {
        const parsed = JSON.parse(setting.value)
        if (Array.isArray(parsed) && parsed.length > 0) {
          looks = parsed
        }
      } catch {
        looks = DEFAULT_LOOKS
      }
    }

    return NextResponse.json({ looks, products })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "STAFF")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
  }

  try {
    const body = await req.json()
    const { looks } = body

    if (!Array.isArray(looks)) {
      return NextResponse.json({ error: "Invalid looks payload" }, { status: 400 })
    }

    await prisma.setting.upsert({
      where: { key: "curated_lookbooks" },
      update: { value: JSON.stringify(looks) },
      create: { key: "curated_lookbooks", value: JSON.stringify(looks) },
    })

    return NextResponse.json({ success: true, count: looks.length })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
