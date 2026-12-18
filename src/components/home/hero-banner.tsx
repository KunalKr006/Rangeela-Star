"use client"

import Image from "next/image"
import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, Flame, MapPin, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/components/i18n/language-provider"

export function HeroBanner() {
  const { t } = useLanguage()

  return (
    <section className="relative overflow-hidden border-b border-border bg-foreground text-white">
      {/* Background Arena Layer + Gradient Overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/hero-arena.svg')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-foreground/90 via-foreground/75 to-foreground/85"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-primary/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="order-2 space-y-6 text-center lg:order-1 lg:col-span-7 lg:text-left xl:col-span-8"
          >
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <Badge
                variant="highlight"
                className="gap-1.5 border-primary/50 bg-highlight/95 px-3 py-1 text-foreground"
              >
                <Sparkles className="size-3 text-primary-hover" />
                {t.hero.taglineBadge}
              </Badge>
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                {t.brand.first}{" "}
                <span className="inline-block rounded-2xl bg-primary px-3 py-0.5 text-primary-foreground shadow-sm">
                  {t.brand.second}
                </span>
              </h1>
              <p className="inline-flex items-center justify-center gap-2 text-sm font-bold tracking-wide text-primary sm:text-base lg:justify-start">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                <span>{t.hero.address}</span>
              </p>
              <p className="mx-auto max-w-2xl text-base leading-relaxed text-gray-200 sm:text-lg lg:mx-0">
                {t.hero.description}
              </p>
            </div>

            <div className="flex flex-col justify-center gap-3 pt-1 sm:flex-row sm:items-center lg:justify-start">
              <motion.div whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
                <Button
                  asChild
                  size="lg"
                  className="h-12 w-full gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-md hover:bg-primary-hover sm:w-auto"
                >
                  <Link href="/tournaments">
                    {t.hero.exploreCta}
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </motion.div>

              <motion.div whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 w-full gap-2 rounded-xl border-white/25 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-xs hover:border-primary hover:bg-white/20 hover:text-white sm:w-auto"
                >
                  <a href="#community-feed">
                    <Flame className="size-4 text-primary" />
                    {t.hero.communityCta}
                  </a>
                </Button>
              </motion.div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="order-1 flex justify-center lg:order-2 lg:col-span-5 lg:justify-end xl:col-span-4"
          >
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full bg-primary/20 blur-2xl"
              />
              <Image
                src="/images/logo-transparent.png"
                alt={t.brand.full}
                width={1080}
                height={1101}
                sizes="(min-width: 1280px) 288px, (min-width: 1024px) 256px, (min-width: 640px) 168px, 140px"
                priority
                className="relative h-auto w-[140px] object-contain drop-shadow-[0_14px_32px_rgba(0,0,0,0.55)] sm:w-[168px] lg:w-64 xl:w-72"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
