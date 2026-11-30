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
  primaryCtaText: string
  primaryCtaHref: string
  secondaryCtaText?: string
  secondaryCtaHref?: string
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "slide-1",
    badge: "Capsule 01 · Heritage Edition",
    headline: "STYLE, WITHIN.",
    subheadline: "The Heritage Arc",
    description: "Export-grade jacquard cotton and modern festive silhouettes. The new standard of Bangladeshi menswear.",
    image: "/hero_banner.jpg",
    primaryCtaText: "Explore Collection",
    primaryCtaHref: "/shop?category=panjabi",
    secondaryCtaText: "View Lookbook",
    secondaryCtaHref: "/lookbook",
  },
  {
    id: "slide-2",
    badge: "Everyday Standard · 200 GSM",
    headline: "ENGINEERED COMFORT.",
    subheadline: "Signature Pique Polos",
    description: "Honeycomb combed knit with anti-roll collar architecture. Built for all-day confidence from boardroom to weekend.",
    image: "/category_polo.jpg",
    primaryCtaText: "Shop Polos",
    primaryCtaHref: "/shop?category=polo",
    secondaryCtaText: "New Arrivals",
    secondaryCtaHref: "/new-arrivals",
  },
  {
    id: "slide-3",
    badge: "Urban Monolith · Heavyweight Drops",
    headline: "MODERN STREETWEAR.",
    subheadline: "Heavyweight Graphic Tees",
    description: "220 GSM bio-washed cotton, relaxed drop shoulders, and durable screen-printed narratives for Dhaka's vanguard.",
    image: "/collection_eid.jpg",
    primaryCtaText: "Shop Streetwear",
    primaryCtaHref: "/shop?category=t-shirts",
    secondaryCtaText: "All Products",
    secondaryCtaHref: "/shop",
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

  return (
    <section
      className="relative h-[85vh] min-h-[620px] max-h-[900px] w-full bg-bindu-navy overflow-hidden group select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Homepage Campaign Hero"
    >
      {/* Background Slides */}
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === currentSlide
        return (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            <Image
              src={slide.image}
              alt={slide.headline}
              fill
              priority={idx === 0}
              sizes="100vw"
              className={`object-cover object-center transition-transform duration-[12s] ease-out ${
                isActive ? "scale-105" : "scale-100"
              }`}
            />
            {/* Cinematic Gradients */}
            <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy via-bindu-navy/40 to-black/30" />
            <div className="absolute inset-0 bg-radial-gradient from-transparent via-transparent to-black/50" />
          </div>
        )
      })}

      {/* Content Container */}
      <div className="relative z-20 container mx-auto px-4 lg:px-8 h-full flex flex-col justify-between py-12 md:py-16">
        {/* Top Spacer */}
        <div />

        {/* Center Headline & Content */}
        <div className="max-w-3xl space-y-5 text-left animate-in fade-in slide-in-from-bottom-6 duration-700">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-[10px] md:text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-3.5 h-3.5 text-bindu-orange" />
            <span>{HERO_SLIDES[currentSlide].badge}</span>
          </div>

          {/* Main Title */}
          <h1 className="font-heading text-5xl sm:text-7xl md:text-8xl lg:text-[100px] font-black text-white tracking-tighter uppercase leading-[0.9] drop-shadow-md">
            {HERO_SLIDES[currentSlide].headline}
          </h1>

          {/* Subtitle & Description */}
          <p className="text-xs sm:text-sm md:text-base text-white/90 max-w-xl font-medium leading-relaxed drop-shadow-sm">
            {HERO_SLIDES[currentSlide].description}
          </p>

          {/* CTA Buttons */}
          <div className="pt-2 flex flex-wrap items-center gap-3 md:gap-4">
            <Link
              href={HERO_SLIDES[currentSlide].primaryCtaHref}
              className="px-8 md:px-10 py-4 bg-bindu-white hover:bg-bindu-orange text-bindu-navy hover:text-white text-xs font-bold uppercase tracking-widest rounded-none transition-all duration-300 shadow-xl flex items-center gap-2 group/btn"
            >
              <span>{HERO_SLIDES[currentSlide].primaryCtaText}</span>
              <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
            </Link>

            {HERO_SLIDES[currentSlide].secondaryCtaText && (
              <Link
                href={HERO_SLIDES[currentSlide].secondaryCtaHref!}
                className="px-8 md:px-10 py-4 bg-transparent hover:bg-white/10 text-white text-xs font-bold uppercase tracking-widest rounded-none border border-white/40 hover:border-white transition-all duration-300 backdrop-blur-xs"
              >
                {HERO_SLIDES[currentSlide].secondaryCtaText}
              </Link>
            )}
          </div>
        </div>

        {/* Bottom Bar: Slide Progress Tabs & Navigation Arrows */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-8 border-t border-white/15">
          {/* Slide Tab Indicators */}
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto pb-1">
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = idx === currentSlide
              return (
                <button
                  key={slide.id}
                  onClick={() => setCurrentSlide(idx)}
                  className={`flex flex-col text-left transition-all duration-300 py-1 focus:outline-none ${
                    isActive ? "opacity-100" : "opacity-40 hover:opacity-75"
                  }`}
                  aria-label={`Jump to slide ${idx + 1}`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-mono text-[10px] font-bold text-white">0{idx + 1}</span>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white hidden md:inline truncate max-w-[140px]">
                      {slide.subheadline}
                    </span>
                  </div>
                  {/* Progress Line */}
                  <div className="w-16 sm:w-24 md:w-32 h-1 bg-white/20 rounded-full overflow-hidden">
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

          {/* Prev / Next Arrows */}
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
