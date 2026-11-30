export type WinterCategory = {
  slug: string
  label: string
  kicker: string
  blurb: string
  image: string
  wideImage?: string
  position: string
}

export const WINTER_CATEGORIES: WinterCategory[] = [
  {
    slug: "blazers",
    label: "Blazers",
    kicker: "Tailored Warmth",
    blurb: "Tweed, check and solid blazers cut sharp for the cold season.",
    image: "/photoshoot/blazers/green-tweed-1.webp",
    position: "50% 22%",
  },
  {
    slug: "jackets",
    label: "Jackets",
    kicker: "Leather · Denim · Bomber",
    blurb: "Leather, corduroy, denim and bomber outer layers.",
    image: "/photoshoot/jackets/brown-leather-43.webp",
    wideImage: "/photoshoot/jackets/group-3-35.webp",
    position: "50% 22%",
  },
  {
    slug: "puffers",
    label: "Puffers & Vests",
    kicker: "Built For The Cold",
    blurb: "Padded jackets and vests for the coldest mornings.",
    image: "/photoshoot/puffers/white-puffer-101.webp",
    position: "50% 25%",
  },
  {
    slug: "hoodies",
    label: "Hoodies",
    kicker: "Everyday Comfort",
    blurb: "Colour-blocked and classic hoodies to layer or wear alone.",
    image: "/photoshoot/hoodies/navy-camel-country-171.webp",
    position: "50% 25%",
  },
  {
    slug: "sweatshirts",
    label: "Sweatshirts",
    kicker: "Clean & Casual",
    blurb: "Crew-neck sweatshirts in textured and graphic styles.",
    image: "/photoshoot/sweatshirts/black-panel-24.webp",
    position: "50% 22%",
  },
  {
    slug: "tracksuits-co-ords",
    label: "Tracksuits & Co-ords",
    kicker: "Matching Sets",
    blurb: "Coordinated sets for travel, training and downtime.",
    image: "/photoshoot/tracksuits-co-ords/white-141.webp",
    position: "50% 30%",
  },
  {
    slug: "sweaters",
    label: "Sweaters",
    kicker: "Knit Layers",
    blurb: "Striped and colour-split knits for the season.",
    image: "/photoshoot/sweaters/brown-white-split-186.webp",
    position: "50% 20%",
  },
]

export const WINTER_GROUP_SHOTS = [
  { src: "/photoshoot/hero/group-blazers-248.webp", alt: "Three men in Bindu winter blazers", label: "Blazers", slug: "blazers" },
  { src: "/photoshoot/hero/group-hoodies-162.webp", alt: "Three men in Bindu hoodies", label: "Hoodies", slug: "hoodies" },
  { src: "/photoshoot/hero/group-puffers-116.webp", alt: "Three men in Bindu puffer jackets", label: "Puffers", slug: "puffers" },
]
