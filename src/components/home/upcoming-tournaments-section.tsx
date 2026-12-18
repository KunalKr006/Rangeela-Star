"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, Calendar, MapPin, Radio, Trophy } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useLanguage } from "@/components/i18n/language-provider"
import {
  formatShortDate,
  type HomeTournamentCardItem,
} from "@/lib/home-types"
import type { RegistrationStatus } from "@/types/database"

export function UpcomingTournamentsSection({
  tournaments,
}: {
  tournaments: HomeTournamentCardItem[]
}) {
  const { t } = useLanguage()

  const getRegistrationBadge = (status: RegistrationStatus) => {
    switch (status) {
      case "open":
        return <Badge variant="open">{t.home.registrationOpen}</Badge>
      case "full":
        return <Badge variant="award">{t.home.slotsFull}</Badge>
      case "closed":
        return <Badge variant="alert">{t.status.closed}</Badge>
    }
  }

  if (tournaments.length === 0) {
    return null
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <Badge variant="highlight" className="gap-1">
            <Trophy className="size-3 text-primary-hover" />
            {t.home.upcomingBadge}
          </Badge>
          <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            {t.home.upcomingHeading}
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {t.home.upcomingSubtitle}
          </p>
        </div>

        <Button
          asChild
          variant="outline"
          size="sm"
          className="gap-1.5 bg-white hover:border-primary-hover hover:bg-highlight"
        >
          <Link href="/tournaments">
            {t.common.allTournaments}
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>

      {tournaments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <Trophy className="mx-auto mb-2 size-6 text-muted-foreground" />
          <p className="text-sm font-bold text-foreground">
            {t.tournaments.emptyUpcoming}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t.home.upcomingSubtitle}
          </p>
        </div>
      ) : (
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0">
          {tournaments.slice(0, 6).map((tournament, index) => (
            <motion.div
              key={tournament.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: Math.min(index * 0.05, 0.25) }}
              whileTap={{ scale: 0.99 }}
              className="w-[82vw] max-w-xs shrink-0 snap-center sm:w-80 md:w-auto md:max-w-none"
            >
              <Card className="flex h-full flex-col justify-between gap-0 overflow-hidden border-border bg-white py-0 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-hover hover:shadow-md">
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-gradient-to-br from-highlight via-white to-surface">
                    {tournament.posterUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tournament.posterUrl}
                        alt={tournament.name}
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex size-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-highlight/90 via-primary/25 to-surface p-4 text-center">
                        <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
                          <Trophy className="size-5" />
                        </span>
                        <span className="text-[11px] font-bold tracking-wider text-foreground/75 uppercase">
                          {t.home.officialLabel}
                        </span>
                      </div>
                    )}

                    <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2">
                      {getRegistrationBadge(tournament.registrationStatus)}
                      {tournament.status === "ongoing" && (
                        <Badge variant="live" className="gap-1 shadow-xs">
                          <Radio className="size-2.5 animate-pulse" />
                          {t.status.live}
                        </Badge>
                      )}
                    </div>
                  </div>

                  <CardHeader className="gap-1.5 px-4 pt-4 pb-2">
                    <CardTitle className="line-clamp-2 text-base font-bold text-foreground">
                      {tournament.name}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-2 px-4 pb-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Calendar className="size-3.5 shrink-0 text-primary-hover" />
                      <span className="truncate font-medium text-foreground">
                        {formatShortDate(tournament.startDate)}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary-hover" />
                      <span className="line-clamp-2">{tournament.venue}</span>
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="flex items-center justify-between border-t border-border bg-surface/80 px-4 py-3">
                  <span className="text-xs font-bold text-foreground">
                    {tournament.entryFee > 0
                      ? `₹${tournament.entryFee.toLocaleString("en-IN")} ${t.common.entry}`
                      : t.common.free}
                  </span>
                  <Button
                    asChild
                    size="xs"
                    variant={
                      tournament.registrationStatus === "open"
                        ? "default"
                        : "outline"
                    }
                  >
                    <Link href={`/tournaments/${tournament.id}`}>{t.common.viewBracket}</Link>
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  )
}
