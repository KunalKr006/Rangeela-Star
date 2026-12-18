"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, Calendar, MapPin, Radio, Trophy, Users } from "lucide-react"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/components/i18n/language-provider"
import {
  formatTournamentDateRange,
  type TournamentCardRecord,
} from "@/lib/tournament-types"

function TournamentLifecycleBadge({
  status,
}: {
  status: TournamentCardRecord["status"]
}) {
  const { t } = useLanguage()
  switch (status) {
    case "ongoing":
      return (
        <Badge variant="live" className="gap-1">
          <Radio className="size-3 animate-pulse" />
          {t.status.ongoing}
        </Badge>
      )
    case "completed":
      return <Badge variant="completed">{t.status.completed}</Badge>
    default:
      return <Badge variant="highlight">{t.status.upcoming}</Badge>
  }
}

function RegistrationBadge({
  status,
}: {
  status: TournamentCardRecord["registrationStatus"]
}) {
  const { t } = useLanguage()
  switch (status) {
    case "open":
      return <Badge variant="open">{t.status.open}</Badge>
    case "full":
      return <Badge variant="award">{t.status.full}</Badge>
    case "closed":
      return <Badge variant="alert">{t.status.closed}</Badge>
  }
}

export function TournamentCard({
  tournament,
  index = 0,
}: {
  tournament: TournamentCardRecord
  index?: number
}) {
  const { t } = useLanguage()
  const poster = tournament.posterUrl ?? tournament.bannerUrl

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.05, 0.25) }}
      whileTap={{ scale: 0.99 }}
      className="h-full"
    >
      <Card className="flex h-full flex-col justify-between gap-0 overflow-hidden border-border bg-white py-0 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-hover hover:shadow-md">
        <div>
          <Link
            href={`/tournaments/${tournament.id}`}
            className="relative block aspect-[16/9] w-full overflow-hidden border-b border-border bg-surface"
          >
            {poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={poster}
                alt={tournament.name}
                className="size-full object-cover transition-transform duration-300 hover:scale-105"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-highlight via-primary/25 to-surface p-4 text-center">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
                  <Trophy className="size-5" />
                </span>
                <span className="text-[11px] font-bold tracking-wider text-foreground/75 uppercase">
                  Rangeela Star Tournament
                </span>
              </div>
            )}

            <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2">
              <TournamentLifecycleBadge status={tournament.status} />
              <RegistrationBadge status={tournament.registrationStatus} />
            </div>
          </Link>

          <CardHeader className="gap-1.5 px-4 pt-4 pb-2">
            <CardTitle className="line-clamp-2 text-base font-bold text-foreground">
              <Link
                href={`/tournaments/${tournament.id}`}
                className="hover:underline hover:decoration-primary hover:decoration-2"
              >
                {tournament.name}
              </Link>
            </CardTitle>
            {tournament.description && (
              <p className="line-clamp-2 text-xs text-muted-foreground">
                {tournament.description}
              </p>
            )}
          </CardHeader>

          <CardContent className="space-y-2.5 px-4 pb-4">
            <div className="flex items-center justify-between rounded-xl bg-highlight/55 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Calendar className="size-3.5 text-primary-hover" />
                {formatTournamentDateRange(
                  tournament.startDate,
                  tournament.endDate
                )}
              </span>
              <span className="font-bold text-foreground">
                {tournament.entryFee > 0
                  ? `₹${tournament.entryFee.toLocaleString("en-IN")}`
                  : t.common.free}
              </span>
            </div>

            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary-hover" />
              <span className="line-clamp-1">{tournament.venue}</span>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Users className="size-3.5 shrink-0 text-primary-hover" />
              <span>{tournament.teamCount} {t.tournaments.participatingTeamsCount}</span>
            </div>
          </CardContent>
        </div>

        <CardFooter className="flex items-center justify-between gap-2 border-t border-border bg-surface/80 px-4 py-3">
          <span className="text-[11px] font-semibold text-muted-foreground capitalize">
            {t.tournaments.registrationLabel}: {t.status[tournament.registrationStatus]}
          </span>
          <Button
            asChild
            size="sm"
            variant={
              tournament.registrationStatus === "open" ? "default" : "outline"
            }
            className="gap-1.5"
          >
            <Link href={`/tournaments/${tournament.id}`}>
              {t.common.viewDetails}
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  )
}
