"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import {
  ArrowRight,
  Award,
  Calendar,
  Edit3,
  MapPin,
  Radio,
  Trophy,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { TeamCrest } from "@/components/tournaments/team-crest"
import { useLanguage } from "@/components/i18n/language-provider"
import { formatMatchDateTime, type MatchRecord } from "@/lib/tournament-types"

export function MatchStatusBadge({ status }: { status: MatchRecord["status"] }) {
  const { t } = useLanguage()
  switch (status) {
    case "live":
      return (
        <Badge variant="live" className="gap-1">
          <Radio className="size-3 animate-pulse" />
          {t.status.live}
        </Badge>
      )
    case "completed":
      return <Badge variant="completed">{t.status.completed}</Badge>
    default:
      return <Badge variant="highlight">{t.status.upcoming}</Badge>
  }
}

interface MatchCardProps {
  match: MatchRecord
  index?: number
  canManage?: boolean
  onEditMatch?: (match: MatchRecord) => void
  onUpdateResult?: (match: MatchRecord) => void
}

export function MatchCard({
  match,
  index = 0,
  canManage = false,
  onEditMatch,
  onUpdateResult,
}: MatchCardProps) {
  const { t } = useLanguage()

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
    >
      <Card className="flex h-full flex-col justify-between gap-0 overflow-hidden border-border bg-white py-0 shadow-xs transition-all hover:border-primary-hover hover:shadow-md">
        <div>
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold text-muted-foreground">
                {match.tournamentName}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Badge variant="outline" className="bg-white text-[10px]">
                {match.stage}
              </Badge>
              <MatchStatusBadge status={match.status} />
            </div>
          </CardHeader>

          <CardContent className="space-y-3 p-4">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <TeamCrest
                  name={match.teamAName}
                  logoUrl={match.teamALogoUrl}
                  size="sm"
                />
                <span className="truncate text-sm font-bold text-foreground">
                  {match.teamAName}
                </span>
              </div>

              {match.status === "upcoming" ? (
                <span className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-extrabold text-muted-foreground">
                  VS
                </span>
              ) : (
                <span className="rounded-lg bg-primary px-2.5 py-1 font-mono text-sm font-extrabold text-primary-foreground shadow-xs">
                  {match.scoreA} - {match.scoreB}
                </span>
              )}

              <div className="flex items-center justify-end gap-2 min-w-0">
                <span className="truncate text-right text-sm font-bold text-foreground">
                  {match.teamBName}
                </span>
                <TeamCrest
                  name={match.teamBName}
                  logoUrl={match.teamBLogoUrl}
                  size="sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3.5 text-primary-hover" />
                {formatMatchDateTime(match.matchDate)}
              </span>
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="size-3.5 shrink-0 text-primary-hover" />
                <span className="truncate">{match.venue}</span>
              </span>
            </div>

            {match.motmPlayer && (
              <Badge variant="award" className="gap-1 text-[11px]">
                <Award className="size-3" />
                MOTM: {match.motmPlayer}
              </Badge>
            )}
          </CardContent>
        </div>

        <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface/70 px-4 py-2.5">
          {canManage && !match.isSample ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => onEditMatch?.(match)}
                className="gap-1 bg-white"
              >
                <Edit3 className="size-3" />
                {t.common.edit}
              </Button>
              <Button
                type="button"
                size="xs"
                onClick={() => onUpdateResult?.(match)}
                className="gap-1"
              >
                <Trophy className="size-3" />
                {t.tournaments.tabResults}
              </Button>
            </div>
          ) : (
            <span className="text-[11px] font-medium text-muted-foreground">
              {match.isSample ? t.tournaments.sampleMatch : t.tournaments.officialFixture}
            </span>
          )}

          <Button
            asChild
            size="xs"
            variant="ghost"
            className="ml-auto gap-1 hover:bg-highlight"
          >
            <Link href={`/matches/${match.id}`}>
              {t.common.matchDetails}
              <ArrowRight className="size-3" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  )
}
