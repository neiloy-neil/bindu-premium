import type { StyledLook } from "@/components/premium/ShopTheLook"

const look = (
  id: string,
  title: string,
  subtitle: string,
  capsule: string,
  image: string,
  description: string,
  category: string,
  slug: string,
  itemName: string,
  y = 42
): StyledLook => ({
  id,
  title,
  subtitle,
  capsule,
  image,
  description,
  href: `/category/${slug}`,
  items: [
    {
      id: `${id}-piece`,
      name: itemName,
      slug,
      href: `/category/${slug}`,
      price: null,
      image,
      category,
      x: 50,
      y,
      sizes: [],
    },
  ],
})

export type WinterCapsule = { title: string; subtitle: string; description: string; looks: StyledLook[] }

export const WINTER_CAPSULES: Record<string, WinterCapsule> = {
  tailoring: {
    title: "Blazers & Tailoring",
    subtitle: "Winter Collection 26/27",
    description: "Sharp blazers in tweed, check and solid weaves, styled with knits and clean trousers.",
    looks: [
      look("tl-emerald", "The Emerald Tweed", "Textured green blazer over a knit", "Blazers", "/photoshoot/blazers/green-tweed-1.webp", "A green tweed blazer worn over a contrast knit for an easy winter formal.", "Blazers", "blazers", "Green Tweed Blazer"),
      look("tl-royal", "Royal Blue Check", "Statement blazer, quiet trousers", "Blazers", "/photoshoot/blazers/royal-blue-254.webp", "A royal blue blazer with a striped layer underneath. Let the colour do the talking.", "Blazers", "blazers", "Royal Blue Blazer"),
      look("tl-black", "Classic Black", "The one that goes with everything", "Blazers", "/photoshoot/blazers/black-224.webp", "A black blazer over a striped knit with light trousers.", "Blazers", "blazers", "Black Blazer"),
    ],
  },
  outerwear: {
    title: "Jackets & Puffers",
    subtitle: "Winter Collection 26/27",
    description: "Leather, bomber and padded outer layers made for Dhaka's coldest weeks.",
    looks: [
      look("ow-leather", "Brown Leather", "A jacket that gets better with wear", "Jackets", "/photoshoot/jackets/brown-leather-43.webp", "A brown leather jacket over a dark crew neck with grey denim.", "Jackets", "jackets", "Brown Leather Jacket"),
      look("ow-puffer", "White Puffer", "Light, bright and warm", "Puffers & Vests", "/photoshoot/puffers/white-puffer-101.webp", "A white hooded puffer layered over a dark knit.", "Puffers & Vests", "puffers", "White Puffer Jacket"),
      look("ow-vest", "Navy Vest Layering", "Vest over stripes", "Puffers & Vests", "/photoshoot/puffers/navy-vest-211.webp", "A navy padded vest over a striped knit with relaxed track trousers.", "Puffers & Vests", "puffers", "Navy Padded Vest"),
    ],
  },
  casual: {
    title: "Hoodies, Sweats & Knits",
    subtitle: "Winter Collection 26/27",
    description: "The comfortable end of the collection: colour-blocked hoodies, crew sweatshirts and striped knits.",
    looks: [
      look("cs-hoodie", "Navy & Camel Hoodie", "Colour-block comfort", "Hoodies", "/photoshoot/hoodies/navy-camel-country-171.webp", "A navy and camel colour-block hoodie with drawcord joggers.", "Hoodies", "hoodies", "Navy & Camel Hoodie"),
      look("cs-sweat", "White Graphic Sweatshirt", "Clean crew neck", "Sweatshirts", "/photoshoot/sweatshirts/white-print-52.webp", "A white crew-neck sweatshirt with a chest print and blue denim.", "Sweatshirts", "sweatshirts", "White Print Sweatshirt"),
      look("cs-knit", "Black Stripe Knit", "Bold stripes, soft knit", "Sweaters", "/photoshoot/sweaters/black-stripe-193.webp", "A black and white striped knit sweater with dark trousers.", "Sweaters", "sweaters", "Black Stripe Sweater"),
    ],
  },
  sets: {
    title: "Tracksuits & Co-ords",
    subtitle: "Winter Collection 26/27",
    description: "Matching sets in camel, black and white for travel days and slow weekends.",
    looks: [
      look("st-white", "White Set", "Contrast tape, matching trousers", "Tracksuits & Co-ords", "/photoshoot/tracksuits-co-ords/white-141.webp", "A white matching set with contrast sleeve tape.", "Tracksuits & Co-ords", "tracksuits-co-ords", "White Co-ord Set", 38),
      look("st-camel", "Camel Set", "Warm neutral, head to toe", "Tracksuits & Co-ords", "/photoshoot/tracksuits-co-ords/camel-127.webp", "A camel crew-neck and jogger set.", "Tracksuits & Co-ords", "tracksuits-co-ords", "Camel Co-ord Set", 38),
      look("st-black", "Black Set", "Easy, dark and sharp", "Tracksuits & Co-ords", "/photoshoot/tracksuits-co-ords/black-123.webp", "A black matching set styled with white trainers.", "Tracksuits & Co-ords", "tracksuits-co-ords", "Black Co-ord Set", 38),
    ],
  },
}
