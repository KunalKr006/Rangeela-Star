"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  Award,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Crown,
  Film,
  Image as ImageIcon,
  Info,
  Loader2,
  MapPin,
  Megaphone,
  Plus,
  Radio,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MediaUploader } from "@/components/shared/media-uploader"
import { MatchCard } from "@/components/tournaments/match-card"
import {
  EditMatchModal,
  PostMatchModal,
  UpdateMatchResultModal,
} from "@/components/tournaments/organizer-match-modals"
import { PostAnnouncementModal } from "@/components/tournaments/organizer-tournament-modals"
import { TeamCrest } from "@/components/tournaments/team-crest"
import { useAuth } from "@/components/auth/auth-provider"
import { useLanguage } from "@/components/i18n/language-provider"
import { useRealtimeMatches } from "@/hooks/use-realtime-matches"
import { createClient } from "@/lib/supabase/client"
import {
  computePointsTable,
  formatTournamentDateRange,
  groupKnockoutStages,
  type MatchRecord,
  type MediaGalleryItem,
  type TournamentDetailPayload,
} from "@/lib/tournament-types"
import { cn } from "cn"

export function TournamentDetailView({
  data,
}: {
  data: TournamentDetailPayload
}) {
  const router = useRouter()
  const { user, profile } = useAuth()
  const { t } = useLanguage()
  const isOrganizerOrAdmin =
    profile?.role === "organizer" || profile?.role === "admin"

  const { tournament, teams, events, gallery: initialGallery } = data

  const [matches, setMatches] = useState<MatchRecord[]>(data.matches)

  useRealtimeMatches({
    onMatchChange: (eventType, updated) => {
      if (updated.tournament_id !== tournament.id) return
      if (eventType === "DELETE") {
        setMatches((prev) => prev.filter((m) => m.id !== updated.id))
        return
      }
      setMatches((prev) =>
        prev.map((m) =>
          m.id === updated.id
            ? {
                ...m,
                scoreA: updated.score_a,
                scoreB: updated.score_b,
                status: updated.status,
                motmPlayer: updated.motm_player,
                venue: updated.venue,
                stage: updated.stage,
                matchDate: updated.match_date,
                description: updated.description,
              }
            : m
        )
      )
    },
  })

  const [gallery, setGallery] = useState<MediaGalleryItem[]>(initialGallery)
  const [lightboxItem, setLightboxItem] = useState<MediaGalleryItem | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)

  const [editMatch, setEditMatch] = useState<MatchRecord | null>(null)
  const [resultMatch, setResultMatch] = useState<MatchRecord | null>(null)
  const [postMatchOpen, setPostMatchOpen] = useState(false)
  const [announcementOpen, setAnnouncementOpen] = useState(false)

  const [addTeamOpen, setAddTeamOpen] = useState(false)
  const [newTeamName, setNewTeamName] = useState("")
  const [newCaptainName, setNewCaptainName] = useState("")
  const [addingTeam, setAddingTeam] = useState(false)

  const fixtureMatches = useMemo(
    () => matches.filter((m) => m.status === "upcoming" || m.status === "live"),
    [matches]
  )
  const completedMatches = useMemo(
    () => matches.filter((m) => m.status === "completed"),
    [matches]
  )
  const pointsTable = useMemo(
    () => computePointsTable(teams, matches),
    [teams, matches]
  )
  const knockoutRounds = useMemo(
    () => groupKnockoutStages(matches),
    [matches]
  )

  const winnersSummary = useMemo(() => {
    const finalMatch = completedMatches.find((m) =>
      /^final$/i.test(m.stage.trim()) || /grand final/i.test(m.stage)
    )
    let champion: string | null = null
    let runnerUp: string | null = null

    if (finalMatch) {
      if (finalMatch.scoreA >= finalMatch.scoreB) {
        champion = finalMatch.teamAName
        runnerUp = finalMatch.teamBName
      } else {
        champion = finalMatch.teamBName
        runnerUp = finalMatch.teamAName
      }
    } else if (tournament.status === "completed" && pointsTable.length >= 2) {
      champion = pointsTable[0]?.teamName ?? null
      runnerUp = pointsTable[1]?.teamName ?? null
    }

    const goalCounts = new Map<string, { count: number; teamName: string }>()
    for (const evt of events) {
      if (evt.eventType !== "goal") continue
      const existing = goalCounts.get(evt.playerName)
      goalCounts.set(evt.playerName, {
        count: (existing?.count ?? 0) + 1,
        teamName: evt.teamName,
      })
    }
    const topScorerEntry = Array.from(goalCounts.entries()).sort(
      (a, b) => b[1].count - a[1].count
    )[0]

    const motmList = Array.from(
      new Set(
        completedMatches
          .map((m) => m.motmPlayer)
          .filter((p): p is string => Boolean(p))
      )
    )

    return {
      champion,
      runnerUp,
      topScorer: topScorerEntry
        ? `${topScorerEntry[0]} (${topScorerEntry[1].teamName} · ${topScorerEntry[1].count})`
        : null,
      motmList,
    }
  }, [completedMatches, events, pointsTable, tournament.status])

  const bannerSrc = tournament.bannerUrl ?? tournament.posterUrl

  const handleAddTeam = async (event: React.FormEvent) => {
    event.preventDefault()
    if (tournament.isSample) return

    const supabase = createClient()
    if (!supabase) return

    setAddingTeam(true)
    const { error } = await supabase.from("teams").insert({
      tournament_id: tournament.id,
      name: newTeamName.trim(),
      captain_name: newCaptainName.trim(),
    })
    setAddingTeam(false)

    if (error) {
      toast.error("Could not add team", { description: error.message })
      return
    }

    toast.success(`Added ${newTeamName.trim()}`)
    setNewTeamName("")
    setNewCaptainName("")
    setAddTeamOpen(false)
    router.refresh()
  }

  const handleGalleryUpload = async (
    publicUrl: string,
    mediaType: "image" | "video",
    filename: string
  ) => {
    if (!user || tournament.isSample) {
      setGallery((prev) => [
        {
          id: `local-${Date.now()}`,
          mediaUrl: publicUrl,
          mediaType: mediaType === "video" ? "video" : "photo",
          caption: filename,
          authorName: profile?.full_name || "Organizer",
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ])
      setUploadOpen(false)
      return
    }

    const supabase = createClient()
    if (!supabase) return

    const dbMediaType = mediaType === "video" ? "video" : "photo"
    const { data: inserted, error } = await supabase
      .from("posts")
      .insert({
        user_id: user.id,
        tournament_id: tournament.id,
        content: `Tournament gallery upload: ${filename}`,
        media_url: publicUrl,
        media_type: dbMediaType,
        is_featured: isOrganizerOrAdmin,
      })
      .select("*")
      .single()

    if (error || !inserted) {
      toast.error("Uploaded to R2, but failed to link gallery post", {
        description: error?.message,
      })
      return
    }

    setGallery((prev) => [
      {
        id: inserted.id,
        mediaUrl: publicUrl,
        mediaType: dbMediaType,
        caption: inserted.content,
        authorName: profile?.full_name || "Athlete",
        createdAt: inserted.created_at,
      },
      ...prev,
    ])
    setUploadOpen(false)
    toast.success("Added to Tournament Gallery!")
    router.refresh()
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm" className="gap-1.5 bg-white">
          <Link href="/tournaments">
            <ArrowLeft className="size-4" />
            {t.common.allTournaments}
          </Link>
        </Button>

        {isOrganizerOrAdmin && !tournament.isSample && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setPostMatchOpen(true)}
              className="gap-1.5"
            >
              <CalendarPlus className="size-3.5" />
              {t.tournaments.postUpcomingMatch}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAddTeamOpen(true)}
              className="gap-1.5 bg-white"
            >
              <Plus className="size-3.5" />
              {t.tournaments.addParticipatingTeam}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAnnouncementOpen(true)}
              className="gap-1.5 bg-white"
            >
              <Megaphone className="size-3.5 text-primary-hover" />
              {t.tournaments.postAnnouncementBtn}
            </Button>
          </div>
        )}
      </div>

      {/* Banner & Registration Overview */}
      <Card className="overflow-hidden border-border bg-white py-0 shadow-xs">
        <div className="relative h-52 w-full overflow-hidden border-b border-border bg-foreground sm:h-64">
          {bannerSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bannerSrc}
              alt={tournament.name}
              className="size-full object-cover opacity-80"
            />
          ) : (
            <div
              aria-hidden="true"
              className="size-full bg-cover bg-center opacity-85"
              style={{ backgroundImage: "url('/images/hero-arena.svg')" }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/95 via-foreground/55 to-foreground/25" />

          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {tournament.status === "ongoing" ? (
                <Badge variant="live" className="gap-1">
                  <Radio className="size-3 animate-pulse" />
                  {t.status.ongoing}
                </Badge>
              ) : tournament.status === "completed" ? (
                <Badge variant="completed">{t.status.completed}</Badge>
              ) : (
                <Badge variant="highlight">{t.status.upcoming}</Badge>
              )}

              <Badge
                variant={
                  tournament.registrationStatus === "open"
                    ? "open"
                    : tournament.registrationStatus === "full"
                      ? "award"
                      : "alert"
                }
                className="capitalize"
              >
                {t.tournaments.registrationLabel}: {t.status[tournament.registrationStatus]}
              </Badge>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {tournament.name}
            </h1>
          </div>
        </div>

        <CardContent className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {tournament.description ||
                "Official Rangeela Star community tournament bracket."}
            </p>
            <div className="flex flex-wrap gap-4 text-xs font-medium text-foreground sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-4 text-primary-hover" />
                {formatTournamentDateRange(
                  tournament.startDate,
                  tournament.endDate
                )}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 text-primary-hover" />
                {tournament.venue}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4 text-primary-hover" />
                {teams.length} {t.tournaments.participatingTeamsCount}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-primary/40 bg-highlight/55 p-4 lg:col-span-4">
            <p className="text-xs font-bold tracking-wider text-foreground uppercase">
              {t.tournaments.registrationDetails}
            </p>
            <div className="mt-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t.tournaments.registrationLabel}</span>
                <span className="font-bold text-foreground capitalize">
                  {t.status[tournament.registrationStatus]}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t.tournaments.teamEntryFee}</span>
                <span className="font-bold text-foreground">
                  {tournament.entryFee > 0
                    ? `₹${tournament.entryFee.toLocaleString("en-IN")}`
                    : t.common.free}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{t.tournaments.matchesListed}</span>
                <span className="font-bold text-foreground">
                  {matches.length}
                </span>
              </div>
            </div>
            <div className="mt-3 border-t border-primary/25 pt-3">
              {tournament.registrationStatus === "open" ? (
                <Button
                  type="button"
                  size="sm"
                  className="w-full gap-1.5"
                  onClick={() =>
                    toast.info(t.tournaments.requestTeamSlot, {
                      description:
                        "Contact the arena organizer desk via /about#contact to confirm your squad slot.",
                    })
                  }
                >
                  <CheckCircle2 className="size-3.5" />
                  {t.tournaments.requestTeamSlot}
                </Button>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Info className="size-3.5 shrink-0" />
                  {t.tournaments.registrationsClosedNote}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tournament Tabs */}
      <Tabs defaultValue="fixtures" className="space-y-5">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-surface p-1 ring-1 ring-border">
          <TabsTrigger
            value="teams"
            className="rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabTeams} ({teams.length})
          </TabsTrigger>
          <TabsTrigger
            value="fixtures"
            className="rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabFixtures} ({fixtureMatches.length})
          </TabsTrigger>
          <TabsTrigger
            value="results"
            className="rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabResults} ({completedMatches.length})
          </TabsTrigger>
          <TabsTrigger
            value="points"
            className="rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabPoints}
          </TabsTrigger>
          <TabsTrigger
            value="brackets"
            className="rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabBrackets}
          </TabsTrigger>
          <TabsTrigger
            value="awards"
            className="rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabAwards}
          </TabsTrigger>
          <TabsTrigger
            value="gallery"
            className="rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabGallery} ({gallery.length})
          </TabsTrigger>
        </TabsList>

        {/* Participating Teams */}
        <TabsContent value="teams">
          {teams.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {teams.map((team, index) => {
                const standing = pointsTable.find((r) => r.teamId === team.id)
                return (
                  <motion.div
                    key={team.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.04, 0.2) }}
                  >
                    <Card className="border-border bg-white shadow-xs">
                      <CardContent className="flex items-center justify-between gap-3 p-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <TeamCrest
                            name={team.name}
                            logoUrl={team.logoUrl}
                            size="lg"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-foreground">
                              {team.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {t.tournaments.captain}: {team.captainName}
                            </p>
                          </div>
                        </div>
                        {standing && (
                          <Badge variant="highlight" className="shrink-0">
                            {standing.points} pts
                          </Badge>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <p className="text-sm font-semibold text-foreground">
                {t.tournaments.noTeamsYet}
              </p>
            </Card>
          )}
        </TabsContent>

        {/* Match Fixtures */}
        <TabsContent value="fixtures">
          {fixtureMatches.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {fixtureMatches.map((match, index) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  index={index}
                  canManage={isOrganizerOrAdmin}
                  onEditMatch={setEditMatch}
                  onUpdateResult={setResultMatch}
                />
              ))}
            </div>
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <p className="text-sm font-semibold text-foreground">
                {t.tournaments.noFixturesYet}
              </p>
            </Card>
          )}
        </TabsContent>

        {/* Results */}
        <TabsContent value="results">
          {completedMatches.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {completedMatches.map((match, index) => (
                <MatchCard
                  key={match.id}
                  match={match}
                  index={index}
                  canManage={isOrganizerOrAdmin}
                  onEditMatch={setEditMatch}
                  onUpdateResult={setResultMatch}
                />
              ))}
            </div>
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <p className="text-sm font-semibold text-foreground">
                {t.tournaments.noResultsYet}
              </p>
            </Card>
          )}
        </TabsContent>

        {/* Points Table */}
        <TabsContent value="points">
          <Card className="overflow-hidden border-border bg-white shadow-xs">
            <CardHeader className="border-b border-border bg-surface px-4 py-3">
              <CardTitle className="flex items-center justify-between text-sm font-bold">
                <span>{t.tournaments.liveStandings}</span>
                <Badge variant="open">{t.tournaments.topTwoQualify}</Badge>
              </CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-border bg-surface/60 text-muted-foreground uppercase">
                  <tr>
                    <th className="px-4 py-3 font-bold">#</th>
                    <th className="px-4 py-3 font-bold">Team</th>
                    <th className="px-3 py-3 text-center font-bold">P</th>
                    <th className="px-3 py-3 text-center font-bold">W</th>
                    <th className="px-3 py-3 text-center font-bold">D</th>
                    <th className="px-3 py-3 text-center font-bold">L</th>
                    <th className="px-3 py-3 text-center font-bold">GF</th>
                    <th className="px-3 py-3 text-center font-bold">GA</th>
                    <th className="px-3 py-3 text-center font-bold">GD</th>
                    <th className="px-4 py-3 text-right font-bold">PTS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pointsTable.length > 0 ? (
                    pointsTable.map((row, idx) => (
                      <tr
                        key={row.teamId}
                        className={cn(
                          idx < 2 ? "bg-highlight/45" : "bg-white",
                          "hover:bg-surface"
                        )}
                      >
                        <td className="px-4 py-3 font-bold text-foreground">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5 font-bold text-foreground">
                            <TeamCrest
                              name={row.teamName}
                              logoUrl={row.logoUrl}
                              size="sm"
                            />
                            <span>{row.teamName}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center">{row.played}</td>
                        <td className="px-3 py-3 text-center font-semibold text-status-open-foreground">
                          {row.won}
                        </td>
                        <td className="px-3 py-3 text-center">{row.drawn}</td>
                        <td className="px-3 py-3 text-center">{row.lost}</td>
                        <td className="px-3 py-3 text-center">{row.goalsFor}</td>
                        <td className="px-3 py-3 text-center">
                          {row.goalsAgainst}
                        </td>
                        <td className="px-3 py-3 text-center font-medium">
                          {row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}
                        </td>
                        <td className="px-4 py-3 text-right font-extrabold text-foreground">
                          {row.points}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={10}
                        className="px-4 py-6 text-center text-muted-foreground"
                      >
                        Add participating teams to generate standings.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* Knockout Brackets */}
        <TabsContent value="brackets">
          {knockoutRounds.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-flow-col md:auto-cols-fr">
              {knockoutRounds.map((round) => (
                <Card
                  key={round.stageTitle}
                  className="border-border bg-surface/70 shadow-xs"
                >
                  <CardHeader className="border-b border-border bg-white px-4 py-3">
                    <CardTitle className="flex items-center justify-between text-xs font-extrabold tracking-wider uppercase">
                      <span>{round.stageTitle}</span>
                      <Badge variant="highlight">{round.matches.length}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 p-3.5">
                    {round.matches.map((m) => {
                      const aWon = m.status === "completed" && m.scoreA > m.scoreB
                      const bWon = m.status === "completed" && m.scoreB > m.scoreA
                      return (
                        <Link
                          key={m.id}
                          href={`/matches/${m.id}`}
                          className="block rounded-xl border border-border bg-white p-3 transition-colors hover:border-primary-hover"
                        >
                          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-muted-foreground">
                            <span>{m.stage}</span>
                            <span className="uppercase">{m.status}</span>
                          </div>
                          <div className="space-y-1.5 text-xs">
                            <div
                              className={cn(
                                "flex items-center justify-between rounded-lg px-2 py-1.5",
                                aWon
                                  ? "bg-status-open-bg font-bold text-status-open-foreground"
                                  : "bg-surface text-foreground"
                              )}
                            >
                              <span className="truncate">{m.teamAName}</span>
                              <span className="font-mono font-extrabold">
                                {m.status === "upcoming" ? "-" : m.scoreA}
                              </span>
                            </div>
                            <div
                              className={cn(
                                "flex items-center justify-between rounded-lg px-2 py-1.5",
                                bWon
                                  ? "bg-status-open-bg font-bold text-status-open-foreground"
                                  : "bg-surface text-foreground"
                              )}
                            >
                              <span className="truncate">{m.teamBName}</span>
                              <span className="font-mono font-extrabold">
                                {m.status === "upcoming" ? "-" : m.scoreB}
                              </span>
                            </div>
                          </div>
                        </Link>
                      )
                    })}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <p className="text-sm font-semibold text-foreground">
                {t.tournaments.noKnockoutRounds}
              </p>
            </Card>
          )}
        </TabsContent>

        {/* Winners & Awards */}
        <TabsContent value="awards">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="border-status-award/40 bg-status-award-bg/60 shadow-xs">
              <CardContent className="space-y-2 p-5">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-status-award text-white">
                  <Crown className="size-5" />
                </span>
                <p className="text-xs font-bold tracking-wider text-status-award-foreground uppercase">
                  {t.tournaments.champion}
                </p>
                <p className="text-lg font-extrabold text-foreground">
                  {winnersSummary.champion ?? t.tournaments.tbc}
                </p>
                {winnersSummary.runnerUp && (
                  <p className="text-xs text-muted-foreground">
                    {t.tournaments.runnerUp}: {winnersSummary.runnerUp}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="border-primary/50 bg-highlight/60 shadow-xs">
              <CardContent className="space-y-2 p-5">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Sparkles className="size-5" />
                </span>
                <p className="text-xs font-bold tracking-wider text-foreground uppercase">
                  {t.tournaments.topScorer}
                </p>
                <p className="text-lg font-extrabold text-foreground">
                  {winnersSummary.topScorer ?? t.tournaments.leaderPending}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.tournaments.calculatedFromEvents}
                </p>
              </CardContent>
            </Card>

            <Card className="border-status-open/30 bg-status-open-bg/60 shadow-xs">
              <CardContent className="space-y-2 p-5">
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-status-open text-white">
                  <Award className="size-5" />
                </span>
                <p className="text-xs font-bold tracking-wider text-status-open-foreground uppercase">
                  {t.tournaments.motmHonours}
                </p>
                {winnersSummary.motmList.length > 0 ? (
                  <ul className="space-y-1 text-sm font-bold text-foreground">
                    {winnersSummary.motmList.map((player) => (
                      <li key={player}>• {player}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm font-semibold text-foreground">
                    {t.tournaments.awardedAfterMatch}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Gallery */}
        <TabsContent value="gallery" className="space-y-4">
          {user && (
            <div className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs font-semibold text-foreground">
                {t.tournaments.uploadGalleryHint}
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => setUploadOpen(true)}
                className="gap-1.5"
              >
                <Plus className="size-3.5" />
                {t.tournaments.uploadMedia}
              </Button>
            </div>
          )}

          {gallery.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gallery.map((item) => (
                <Card
                  key={item.id}
                  className="overflow-hidden border-border bg-white py-0 shadow-xs"
                >
                  <div className="relative aspect-video bg-surface">
                    {item.mediaType === "video" ? (
                      <video
                        src={item.mediaUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="size-full bg-black object-contain"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setLightboxItem(item)}
                        className="block size-full cursor-zoom-in"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.mediaUrl}
                          alt={item.caption}
                          className="size-full object-cover"
                        />
                      </button>
                    )}
                    <Badge
                      variant="secondary"
                      className="absolute top-2 left-2 gap-1 bg-white/90 text-[10px]"
                    >
                      {item.mediaType === "video" ? (
                        <Film className="size-3" />
                      ) : (
                        <ImageIcon className="size-3" />
                      )}
                      {item.mediaType}
                    </Badge>
                  </div>
                  <CardContent className="space-y-1 p-3.5">
                    <p className="line-clamp-2 text-xs font-medium text-foreground">
                      {item.caption}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      By {item.authorName}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <Trophy className="mx-auto mb-2 size-6 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">
                {t.tournaments.noGalleryYet}
              </p>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Modals */}
      {isOrganizerOrAdmin && postMatchOpen && (
        <PostMatchModal
          open={postMatchOpen}
          onOpenChange={setPostMatchOpen}
          tournaments={[tournament]}
          teamsByTournament={{ [tournament.id]: teams }}
          defaultTournamentId={tournament.id}
        />
      )}

      {isOrganizerOrAdmin && announcementOpen && (
        <PostAnnouncementModal
          open={announcementOpen}
          onOpenChange={setAnnouncementOpen}
          tournaments={[tournament]}
          defaultTournamentId={tournament.id}
        />
      )}

      {editMatch && (
        <EditMatchModal
          key={editMatch.id}
          open={Boolean(editMatch)}
          onOpenChange={(open) => !open && setEditMatch(null)}
          match={editMatch}
        />
      )}

      {resultMatch && (
        <UpdateMatchResultModal
          key={resultMatch.id}
          open={Boolean(resultMatch)}
          onOpenChange={(open) => !open && setResultMatch(null)}
          match={resultMatch}
        />
      )}

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="border-border bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold">
              {t.tournaments.uploadMedia}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Media uploads directly to Cloudflare R2 under tournaments/.
            </DialogDescription>
          </DialogHeader>
          <MediaUploader
            folder="tournaments/"
            accept="all"
            label="Photo or Video Highlight"
            onUploadComplete={(res) =>
              void handleGalleryUpload(
                res.publicUrl,
                res.mediaType,
                res.filename
              )
            }
          />
        </DialogContent>
      </Dialog>

      <Dialog open={addTeamOpen} onOpenChange={setAddTeamOpen}>
        <DialogContent className="border-border bg-white sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold">
              {t.tournaments.addParticipatingTeam}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Register a team for {tournament.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddTeam} className="space-y-3">
            <Input
              required
              placeholder="Team name"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
            />
            <Input
              required
              placeholder="Captain full name"
              value={newCaptainName}
              onChange={(e) => setNewCaptainName(e.target.value)}
            />
            <Button type="submit" disabled={addingTeam} className="w-full gap-1.5">
              {addingTeam && <Loader2 className="size-3.5 animate-spin" />}
              {t.common.add}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(lightboxItem)}
        onOpenChange={(open) => !open && setLightboxItem(null)}
      >
        <DialogContent className="border-border bg-white p-3 sm:max-w-2xl">
          {lightboxItem && (
            <div className="space-y-2">
              <DialogTitle className="text-sm font-bold">
                {lightboxItem.authorName}
              </DialogTitle>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxItem.mediaUrl}
                alt={lightboxItem.caption}
                className="max-h-[75vh] w-full rounded-xl object-contain bg-surface"
              />
              <p className="text-xs text-muted-foreground">
                {lightboxItem.caption}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
