"use client"

import { useState, useEffect, useCallback } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles } from "lucide-react"

export interface HeroSlide {
  id: string
  badge: string
  headline: string
  subheadline: string
  description: string
  image: string
  imageAlt: string
  imagePosition: string
  primaryCtaText: string
  primaryCtaHref: string
  secondaryCtaText?: string
  secondaryCtaHref?: string
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "slide-1",
    badge: "New Season Is Here",
    headline: "WINTER COLLECTION 26/27",
    subheadline: "Winter 26/27",
    description: "Blazers, jackets, puffers, hoodies, sweatshirts, co-ords and sweaters. The new season is in.",
    image: "/photoshoot/hero/blazer-green-1.webp",
    imageAlt: "Model in a green tweed Bindu blazer",
    imagePosition: "50% 20%",
    primaryCtaText: "Shop Winter",
    primaryCtaHref: "/winter",
    secondaryCtaText: "Visit Our Outlets",
    secondaryCtaHref: "/stores",
  },
  {
    id: "slide-2",
    badge: "Leather · Denim · Bomber",
    headline: "OUTER LAYERS, SORTED.",
    subheadline: "Jackets",
    description: "Brown leather, corduroy shackets, denim and bombers. Pick the one that carries the rest of your wardrobe.",
    image: "/photoshoot/hero/jacket-leather-43.webp",
    imageAlt: "Model in a brown leather Bindu jacket",
    imagePosition: "50% 22%",
    primaryCtaText: "Shop Jackets",
    primaryCtaHref: "/category/jackets",
    secondaryCtaText: "Winter Lookbook",
    secondaryCtaHref: "/lookbook",
  },
  {
    id: "slide-3",
    badge: "Puffers & Vests",
    headline: "BUILT FOR THE COLD.",
    subheadline: "Puffers & Vests",
    description: "Padded jackets and vests that keep the chill out without the bulk.",
    image: "/photoshoot/hero/puffer-white-101.webp",
    imageAlt: "Model in a white Bindu puffer jacket",
    imagePosition: "50% 25%",
    primaryCtaText: "Shop Puffers",
    primaryCtaHref: "/category/puffers",
    secondaryCtaText: "All Winter",
    secondaryCtaHref: "/winter",
  },
  {
    id: "slide-4",
    badge: "Hoodies & Sweatshirts",
    headline: "COMFORT, ELEVATED.",
    subheadline: "Hoodies",
    description: "Colour-blocked hoodies and clean crew sweatshirts for every cold-weather day.",
    image: "/photoshoot/hero/hoodie-navy-camel-171.webp",
    imageAlt: "Model in a navy and camel Bindu hoodie",
    imagePosition: "50% 25%",
    primaryCtaText: "Shop Hoodies",
    primaryCtaHref: "/category/hoodies",
    secondaryCtaText: "Sweatshirts",
    secondaryCtaHref: "/category/sweatshirts",
  },
]

export default function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length)
  }, [])

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
  }, [])

  useEffect(() => {
    if (isPaused) return
    const interval = setInterval(() => {
      nextSlide()
    }, 6000)
    return () => clearInterval(interval)
  }, [isPaused, nextSlide])

  const slide = HERO_SLIDES[currentSlide]

  return (
    <section
      className="relative h-[88vh] min-h-[640px] max-h-[920px] w-full bg-bindu-navy overflow-hidden group select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Homepage Campaign Hero"
    >
      {/* Photo slides: full-bleed on mobile/tablet, right half on desktop */}
      {HERO_SLIDES.map((s, idx) => {
        const isActive = idx === currentSlide
        return (
          <div
            key={s.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
            }`}
            aria-hidden={!isActive}
          >
            <div className="absolute inset-0 lg:left-1/2 overflow-hidden">
              <Image
                src={s.image}
                alt={s.imageAlt}
                fill
                priority={idx === 0}
                sizes="(max-width: 1024px) 100vw, 50vw"
                style={{ objectPosition: s.imagePosition }}
                className={`object-cover transition-transform duration-[12s] ease-out ${
                  isActive ? "scale-105" : "scale-100"
                }`}
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy via-bindu-navy/55 to-bindu-navy/10 lg:hidden" />
            <div className="hidden lg:block absolute inset-y-0 left-1/2 w-48 -translate-x-px bg-gradient-to-r from-bindu-navy to-transparent" />
          </div>
        )
      })}

      {/* Content Container */}
      <div className="relative z-20 container mx-auto px-4 lg:px-8 h-full flex flex-col justify-between py-10 md:py-14">
        <div />

        <div className="max-w-xl lg:max-w-[44%] space-y-5 text-left animate-in fade-in slide-in-from-bottom-6 duration-700" key={slide.id}>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-[10px] md:text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-bindu-orange" />
            <span>{slide.badge}</span>
          </div>

          <h1 className="font-heading text-4xl sm:text-6xl xl:text-7xl font-black text-white tracking-tighter uppercase leading-[0.95] drop-shadow-md">
            {slide.headline}
          </h1>

          <p className="text-xs sm:text-sm md:text-base text-white/90 max-w-md font-medium leading-relaxed drop-shadow-sm">
            {slide.description}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3 md:gap-4">
            <Link
              href={slide.primaryCtaHref}
              className="px-8 md:px-10 py-4 bg-bindu-orange hover:bg-bindu-white text-white hover:text-bindu-navy text-xs font-bold uppercase tracking-widest rounded-none transition-all duration-300 shadow-xl flex items-center gap-2 group/btn"
            >
              <span>{slide.primaryCtaText}</span>
              <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
            </Link>

            {slide.secondaryCtaText && (
              <Link
                href={slide.secondaryCtaHref!}
                className="px-8 md:px-10 py-4 bg-transparent hover:bg-white/10 text-white text-xs font-bold uppercase tracking-widest rounded-none border border-white/40 hover:border-white transition-all duration-300"
              >
                {slide.secondaryCtaText}
              </Link>
            )}
          </div>
        </div>

        {/* Bottom Bar: Slide Progress Tabs & Navigation Arrows */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-8 border-t border-white/15">
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto pb-1">
            {HERO_SLIDES.map((s, idx) => {
              const isActive = idx === currentSlide
              return (
                <button
                  key={s.id}
                  onClick={() => setCurrentSlide(idx)}
                  className={`flex flex-col text-left transition-all duration-300 py-1 focus:outline-none ${
                    isActive ? "opacity-100" : "opacity-40 hover:opacity-75"
                  }`}
                  aria-label={`Jump to slide ${idx + 1}`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-mono text-[10px] font-bold text-white">0{idx + 1}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white hidden md:inline truncate max-w-[140px]">
                      {s.subheadline}
                    </span>
                  </div>
                  <div className="w-14 sm:w-24 md:w-32 h-1 bg-white/20 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-bindu-orange rounded-full transition-all ${
                        isActive ? "w-full duration-[6000ms] ease-linear" : "w-0"
                      }`}
                    />
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={prevSlide}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm border border-white/20 transition-colors focus:outline-none"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={nextSlide}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-sm border border-white/20 transition-colors focus:outline-none"
              aria-label="Next Slide"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
