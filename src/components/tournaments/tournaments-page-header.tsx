"use client"

import { Trophy } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/components/i18n/language-provider"

export function TournamentsPageHeader() {
  const { t } = useLanguage()

  return (
    <div className="space-y-2 rounded-2xl border border-border bg-gradient-to-r from-highlight/80 via-white to-surface p-5 sm:p-6">
      <Badge variant="highlight" className="gap-1.5">
        <Trophy className="size-3.5 text-primary-hover" />
        {t.tournaments.badge}
      </Badge>
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        {t.tournaments.heading}
      </h1>
      <p className="max-w-2xl text-sm text-muted-foreground">
        {t.tournaments.intro}
      </p>
    </div>
  )
}
