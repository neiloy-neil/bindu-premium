"use client"

import Link from "next/link"
import Image from "next/image"
import { ArrowUpRight } from "lucide-react"

export default function CategoryBentoGrid() {
  return (
    <section className="py-20 bg-bindu-white" aria-label="Category Bento Grid">
      <div className="container mx-auto px-4 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-bindu-orange block mb-2">
              Curated Collections
            </span>
            <h2 className="font-heading text-3xl md:text-5xl font-bold text-bindu-navy uppercase tracking-tight">
              Explore By Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-bindu-navy border-b border-bindu-navy pb-1 hover:text-bindu-orange hover:border-bindu-orange transition-colors"
          >
            <span>View All Categories</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 auto-rows-[280px] md:auto-rows-[320px]">
          {/* Tile 1: Panjabi (Hero Tall / 2 rows on desktop) */}
          <Link
            href="/shop?category=panjabi"
            className="md:col-span-2 md:row-span-2 relative rounded-3xl overflow-hidden group bg-bindu-light-grey border border-bindu-border-grey shadow-xs"
          >
            <Image
              src="/category_panjabi.jpg"
              alt="Panjabi Collection"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/90 via-bindu-navy/30 to-transparent" />

            {/* Badge */}
            <div className="absolute top-5 left-5 z-10">
              <span className="bg-bindu-white/90 backdrop-blur-md text-bindu-navy text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full border border-white/40">
                Signature Capsule
              </span>
            </div>

            {/* Bottom Content */}
            <div className="absolute bottom-6 left-6 right-6 z-10 text-white flex items-end justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-bindu-orange block mb-1">
                  Festive & Traditional
                </span>
                <h3 className="font-heading font-black text-3xl sm:text-4xl lg:text-5xl uppercase tracking-tight">
                  The Panjabi Edit
                </h3>
                <p className="text-xs text-white/80 max-w-sm mt-2 hidden sm:block">
                  Jacquard weaves, tailored mandarin collars, and refined breathable cotton.
                </p>
              </div>

              <div className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center group-hover:bg-bindu-orange group-hover:border-bindu-orange transition-all duration-300 shrink-0">
                <ArrowUpRight className="w-5 h-5 text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            </div>
          </Link>

          {/* Tile 2: Polo Shirts */}
          <Link
            href="/shop?category=polo"
            className="md:col-span-1 lg:col-span-2 relative rounded-3xl overflow-hidden group bg-bindu-light-grey border border-bindu-border-grey shadow-xs"
          >
            <Image
              src="/category_polo.jpg"
              alt="Polo Shirts"
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover object-top group-hover:scale-105 transition-transform duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/85 via-bindu-navy/20 to-transparent" />

            <div className="absolute top-4 left-4 z-10">
              <span className="bg-bindu-white/90 backdrop-blur-md text-bindu-navy text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                200 GSM Pique
              </span>
            </div>

            <div className="absolute bottom-5 left-5 right-5 z-10 text-white flex items-end justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-orange block">
                  Everyday Standard
                </span>
                <h3 className="font-heading font-bold text-2xl uppercase tracking-tight mt-0.5">
                  Pique Polos
                </h3>
              </div>

              <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center group-hover:bg-bindu-orange transition-colors shrink-0">
                <ArrowUpRight className="w-4 h-4 text-white" />
              </div>
            </div>
          </Link>

          {/* Tile 3: Shirts (Formal & Casual) */}
          <Link
            href="/shop?category=shirts"
            className="relative rounded-3xl overflow-hidden group bg-bindu-light-grey border border-bindu-border-grey shadow-xs"
          >
            <Image
              src="https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?q=80&w=1000&auto=format&fit=crop"
              alt="Shirts Collection"
              fill
              sizes="(max-width: 768px) 100vw, 25vw"
              className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/90 via-bindu-navy/30 to-transparent" />

            <div className="absolute top-4 left-4 z-10">
              <span className="bg-bindu-white/90 backdrop-blur-md text-bindu-navy text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                Oxford Weaves
              </span>
            </div>

            <div className="absolute bottom-5 left-5 right-5 z-10 text-white flex items-end justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-orange block">
                  Office to Weekend
                </span>
                <h3 className="font-heading font-bold text-xl uppercase tracking-tight mt-0.5">
                  Shirts
                </h3>
              </div>
              <div className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center group-hover:bg-bindu-orange transition-colors shrink-0">
                <ArrowUpRight className="w-4 h-4 text-white" />
              </div>
            </div>
          </Link>

          {/* Tile 4: T-Shirts */}
          <Link
            href="/shop?category=t-shirts"
            className="relative rounded-3xl overflow-hidden group bg-bindu-light-grey border border-bindu-border-grey shadow-xs"
          >
            <Image
              src="https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=1000&auto=format&fit=crop"
              alt="T-Shirts Collection"
              fill
              sizes="(max-width: 768px) 100vw, 25vw"
              className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bindu-navy/90 via-bindu-navy/30 to-transparent" />

            <div className="absolute top-4 left-4 z-10">
              <span className="bg-bindu-white/90 backdrop-blur-md text-bindu-navy text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                220 GSM Heavyweight
              </span>
            </div>

            <div className="absolute bottom-5 left-5 right-5 z-10 text-white flex items-end justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-bindu-orange block">
                  Bio-Washed
                </span>
                <h3 className="font-heading font-bold text-xl uppercase tracking-tight mt-0.5">
                  T-Shirts
                </h3>
              </div>
              <div className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center group-hover:bg-bindu-orange transition-colors shrink-0">
                <ArrowUpRight className="w-4 h-4 text-white" />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  )
}
