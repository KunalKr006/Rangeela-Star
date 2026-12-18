"use client"

import { useMemo, useState } from "react"
import {
  Calendar,
  CalendarPlus,
  Edit3,
  MapPin,
  Megaphone,
  Plus,
  Radio,
  Search,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { TournamentCard } from "@/components/tournaments/tournament-card"
import { MatchCard } from "@/components/tournaments/match-card"
import {
  EditMatchModal,
  PostMatchModal,
  UpdateMatchResultModal,
} from "@/components/tournaments/organizer-match-modals"
import {
  AddTeamModal,
  CreateTournamentModal,
  PostAnnouncementModal,
} from "@/components/tournaments/organizer-tournament-modals"
import { useAuth } from "@/components/auth/auth-provider"
import { useLanguage } from "@/components/i18n/language-provider"
import { useRealtimeMatches } from "@/hooks/use-realtime-matches"
import type {
  MatchRecord,
  TournamentsPagePayload,
} from "@/lib/tournament-types"
import type { TournamentStatus } from "@/types/database"

export function TournamentsDirectory({
  data,
}: {
  data: TournamentsPagePayload
}) {
  const { profile } = useAuth()
  const { t } = useLanguage()
  const isOrganizerOrAdmin =
    profile?.role === "organizer" || profile?.role === "admin"

  const [activeTab, setActiveTab] = useState<TournamentStatus>("upcoming")
  const [searchQuery, setSearchQuery] = useState("")
  const [venueFilter, setVenueFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState("")

  const [createTournamentOpen, setCreateTournamentOpen] = useState(false)
  const [addTeamOpen, setAddTeamOpen] = useState(false)
  const [announcementOpen, setAnnouncementOpen] = useState(false)
  const [postMatchOpen, setPostMatchOpen] = useState(false)
  const [editMatchOpen, setEditMatchOpen] = useState(false)
  const [resultMatchOpen, setResultMatchOpen] = useState(false)
  const [selectedMatch, setSelectedMatch] = useState<MatchRecord | null>(null)
  const [realtimePatches, setRealtimePatches] = useState<
    Record<string, Partial<MatchRecord> | "deleted">
  >({})

  useRealtimeMatches({
    onMatchChange: (eventType, updated) => {
      setRealtimePatches((prev) => {
        if (eventType === "DELETE") {
          return { ...prev, [updated.id]: "deleted" }
        }
        return {
          ...prev,
          [updated.id]: {
            scoreA: updated.score_a,
            scoreB: updated.score_b,
            status: updated.status,
            motmPlayer: updated.motm_player,
            venue: updated.venue,
            stage: updated.stage,
            matchDate: updated.match_date,
            description: updated.description,
          },
        }
      })
    },
  })

  const liveMatches = useMemo(() => {
    const merged = [...data.upcomingMatches, ...data.matchResults]
    return merged
      .filter((m) => realtimePatches[m.id] !== "deleted")
      .map((m) => {
        const patch = realtimePatches[m.id]
        return patch && patch !== "deleted" ? { ...m, ...patch } : m
      })
  }, [data.upcomingMatches, data.matchResults, realtimePatches])

  const venueOptions = useMemo(() => {
    return Array.from(new Set(data.tournaments.map((t) => t.venue))).sort()
  }, [data.tournaments])

  const allMatches = liveMatches

  const upcomingMatchesList = useMemo(
    () => liveMatches.filter((m) => m.status === "upcoming"),
    [liveMatches]
  )
  const matchResultsList = useMemo(
    () =>
      liveMatches
        .filter((m) => m.status !== "upcoming")
        .sort((a, b) => b.matchDate.localeCompare(a.matchDate)),
    [liveMatches]
  )

  const filteredTournaments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return data.tournaments.filter((t) => {
      const matchesSearch =
        !query ||
        [t.name, t.venue, t.description ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(query)
      const matchesVenue = venueFilter === "all" || t.venue === venueFilter
      const matchesDate =
        !dateFilter || t.endDate.slice(0, 10) >= dateFilter
      return matchesSearch && matchesVenue && matchesDate
    })
  }, [data.tournaments, searchQuery, venueFilter, dateFilter])

  const upcomingTournaments = filteredTournaments.filter(
    (t) => t.status === "upcoming"
  )
  const ongoingTournaments = filteredTournaments.filter(
    (t) => t.status === "ongoing"
  )
  const completedTournaments = filteredTournaments.filter(
    (t) => t.status === "completed"
  )

  const filteredUpcomingMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return upcomingMatchesList.filter((m) => {
      const matchesSearch =
        !query ||
        [m.tournamentName, m.teamAName, m.teamBName, m.venue, m.stage]
          .join(" ")
          .toLowerCase()
          .includes(query)
      const matchesDate =
        !dateFilter || m.matchDate.slice(0, 10) >= dateFilter
      return matchesSearch && matchesDate
    })
  }, [upcomingMatchesList, searchQuery, dateFilter])

  const filteredMatchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return matchResultsList.filter((m) => {
      const matchesSearch =
        !query ||
        [m.tournamentName, m.teamAName, m.teamBName, m.venue, m.stage]
          .join(" ")
          .toLowerCase()
          .includes(query)
      const matchesDate =
        !dateFilter || m.matchDate.slice(0, 10) >= dateFilter
      return matchesSearch && matchesDate
    })
  }, [matchResultsList, searchQuery, dateFilter])

  const openEditForMatch = (match: MatchRecord | null) => {
    setSelectedMatch(match)
    setEditMatchOpen(true)
  }

  const openResultsForMatch = (match: MatchRecord | null) => {
    setSelectedMatch(match)
    setResultMatchOpen(true)
  }

  const renderTournamentList = (
    items: typeof filteredTournaments,
    emptyLabel: string
  ) => {
    if (items.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="text-sm font-bold text-foreground">{emptyLabel}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t.tournaments.emptyHint}
          </p>
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((tournament, index) => (
          <TournamentCard
            key={tournament.id}
            tournament={tournament}
            index={index}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-10">
      {isOrganizerOrAdmin && (
        <div className="flex flex-col gap-3 rounded-2xl border border-primary/50 bg-highlight/75 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-primary-hover" />
              <span className="text-xs font-extrabold tracking-wider text-foreground uppercase">
                {t.tournaments.organizerControls} ({profile?.role ? t.roles[profile.role] : ""})
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t.tournaments.organizerHint}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateTournamentOpen(true)}
              className="gap-1.5"
            >
              <Plus className="size-3.5" />
              {t.tournaments.newTournamentBtn}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAddTeamOpen(true)}
              className="gap-1.5 bg-white"
            >
              <Users className="size-3.5" />
              {t.tournaments.addTeamBtn}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPostMatchOpen(true)}
              className="gap-1.5 bg-white"
            >
              <CalendarPlus className="size-3.5" />
              {t.tournaments.postUpcomingMatch}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openEditForMatch(null)}
              className="gap-1.5 bg-white"
            >
              <Edit3 className="size-3.5" />
              {t.tournaments.editMatchDetails}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openResultsForMatch(null)}
              className="gap-1.5 bg-white"
            >
              <Trophy className="size-3.5 text-status-award" />
              {t.tournaments.updateMatchResults}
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
        </div>
      )}

      {/* Search + Venue/Date Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-surface p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.tournaments.searchPlaceholder}
            aria-label={t.tournaments.searchPlaceholder}
            className="h-10 bg-white pl-9 text-sm"
          />
        </div>

        <div className="relative md:col-span-4">
          <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <select
            value={venueFilter}
            onChange={(e) => setVenueFilter(e.target.value)}
            aria-label="Filter by venue"
            className="h-10 w-full rounded-lg border border-input bg-white pr-3 pl-9 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="all">{t.tournaments.allVenues}</option>
            {venueOptions.map((venue) => (
              <option key={venue} value={venue}>
                {venue}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 md:col-span-3">
          <div className="relative flex-1">
            <Calendar className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter from date"
              className="h-10 bg-white pl-9 text-sm"
            />
          </div>
          {(searchQuery || venueFilter !== "all" || dateFilter) && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setSearchQuery("")
                setVenueFilter("all")
                setDateFilter("")
              }}
            >
              {t.common.clear}
            </Button>
          )}
        </div>
      </div>

      {/* Tournament Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as TournamentStatus)}
        className="space-y-5"
      >
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-surface p-1 ring-1 ring-border sm:w-fit">
          <TabsTrigger
            value="upcoming"
            className="rounded-md px-3.5 py-2 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabUpcoming} ({upcomingTournaments.length})
          </TabsTrigger>
          <TabsTrigger
            value="ongoing"
            className="rounded-md px-3.5 py-2 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabOngoing} ({ongoingTournaments.length})
          </TabsTrigger>
          <TabsTrigger
            value="completed"
            className="rounded-md px-3.5 py-2 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            {t.tournaments.tabCompleted} ({completedTournaments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
          {renderTournamentList(
            upcomingTournaments,
            t.tournaments.emptyUpcoming
          )}
        </TabsContent>
        <TabsContent value="ongoing">
          {renderTournamentList(
            ongoingTournaments,
            t.tournaments.emptyOngoing
          )}
        </TabsContent>
        <TabsContent value="completed">
          {renderTournamentList(
            completedTournaments,
            t.tournaments.emptyCompleted
          )}
        </TabsContent>
      </Tabs>

      {/* Upcoming Matches Section */}
      <section className="space-y-4 border-t border-border pt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <Badge variant="highlight">{t.tournaments.fixturesBadge}</Badge>
            <h2 className="text-xl font-extrabold text-foreground">
              {t.tournaments.upcomingMatches}
            </h2>
          </div>
          {isOrganizerOrAdmin && (
            <Button
              type="button"
              size="xs"
              onClick={() => setPostMatchOpen(true)}
              className="gap-1"
            >
              <CalendarPlus className="size-3.5" />
              {t.tournaments.scheduleMatch}
            </Button>
          )}
        </div>

        {filteredUpcomingMatches.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredUpcomingMatches.map((match, index) => (
              <MatchCard
                key={match.id}
                match={match}
                index={index}
                canManage={isOrganizerOrAdmin}
                onEditMatch={openEditForMatch}
                onUpdateResult={openResultsForMatch}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-sm text-muted-foreground">
            {t.tournaments.noUpcomingMatches}
          </p>
        )}
      </section>

      {/* Match Results Section */}
      <section className="space-y-4 border-t border-border pt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <Badge variant="live" className="gap-1">
              <Radio className="size-2.5" />
              {t.tournaments.liveFinalBadge}
            </Badge>
            <h2 className="text-xl font-extrabold text-foreground">
              {t.tournaments.matchResults}
            </h2>
          </div>
        </div>

        {filteredMatchResults.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredMatchResults.map((match, index) => (
              <MatchCard
                key={match.id}
                match={match}
                index={index}
                canManage={isOrganizerOrAdmin}
                onEditMatch={openEditForMatch}
                onUpdateResult={openResultsForMatch}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-sm text-muted-foreground">
            {t.tournaments.noMatchResults}
          </p>
        )}
      </section>

      {isOrganizerOrAdmin && createTournamentOpen && (
        <CreateTournamentModal
          open={createTournamentOpen}
          onOpenChange={setCreateTournamentOpen}
        />
      )}

      {isOrganizerOrAdmin && addTeamOpen && (
        <AddTeamModal
          open={addTeamOpen}
          onOpenChange={setAddTeamOpen}
          tournaments={data.tournaments}
        />
      )}

      {isOrganizerOrAdmin && announcementOpen && (
        <PostAnnouncementModal
          open={announcementOpen}
          onOpenChange={setAnnouncementOpen}
          tournaments={data.tournaments}
        />
      )}

      {isOrganizerOrAdmin && postMatchOpen && (
        <PostMatchModal
          open={postMatchOpen}
          onOpenChange={setPostMatchOpen}
          tournaments={data.tournaments}
          teamsByTournament={data.teamsByTournament}
        />
      )}

      {isOrganizerOrAdmin && editMatchOpen && (
        <EditMatchModal
          key={selectedMatch?.id ?? "edit-selector"}
          open={editMatchOpen}
          onOpenChange={setEditMatchOpen}
          match={selectedMatch}
          availableMatches={allMatches}
        />
      )}

      {isOrganizerOrAdmin && resultMatchOpen && (
        <UpdateMatchResultModal
          key={selectedMatch?.id ?? "result-selector"}
          open={resultMatchOpen}
          onOpenChange={setResultMatchOpen}
          match={selectedMatch}
          availableMatches={allMatches}
        />
      )}
    </div>
  )
}
