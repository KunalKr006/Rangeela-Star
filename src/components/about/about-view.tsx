"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, Trophy } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/components/i18n/language-provider"

export function AboutView() {
  const { t } = useLanguage()

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4 rounded-3xl border border-border bg-gradient-to-br from-highlight/85 via-white to-surface p-6 shadow-xs sm:p-8"
      >
        <Badge variant="highlight" className="gap-1.5">
          <Trophy className="size-3.5 text-primary-hover" />
          {t.about.badge}
        </Badge>
        <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          {t.about.heroStart}{" "}
          <span className="inline-block rounded-xl bg-primary px-2.5 py-0.5 text-primary-foreground">
            {t.about.heroHighlight}
          </span>
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {t.about.heroDescription}
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Button asChild size="lg" className="gap-2">
            <Link href="/tournaments">
              {t.hero.exploreCta}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </motion.section>
    </div>
  )
}
