"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CalendarPlus, Edit3, Loader2, Trophy } from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ErrorBanner } from "@/components/shared/error-banner"
import { useLanguage } from "@/components/i18n/language-provider"
import { createClient } from "@/lib/supabase/client"
import type {
  MatchRecord,
  TournamentCardRecord,
  TournamentTeamItem,
} from "@/lib/tournament-types"
import type { MatchEventType, MatchStatus } from "@/types/database"

function toDateTimeLocalValue(iso: string): string {
  try {
    const d = new Date(iso)
    const pad = (n: number) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  } catch {
    return ""
  }
}

interface PostMatchModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tournaments: TournamentCardRecord[]
  teamsByTournament: Record<string, TournamentTeamItem[]>
  defaultTournamentId?: string
  onSuccess?: () => void
}

export function PostMatchModal({
  open,
  onOpenChange,
  tournaments,
  teamsByTournament,
  defaultTournamentId,
  onSuccess,
}: PostMatchModalProps) {
  const router = useRouter()
  const { t } = useLanguage()
  const realTournaments = tournaments.filter((item) => !item.isSample)

  const [tournamentId, setTournamentId] = useState(
    defaultTournamentId ?? realTournaments[0]?.id ?? ""
  )
  const teams = teamsByTournament[tournamentId] ?? []

  const [teamAId, setTeamAId] = useState(teams[0]?.id ?? "")
  const [teamBId, setTeamBId] = useState(teams[1]?.id ?? "")
  const [matchDate, setMatchDate] = useState("")
  const [venue, setVenue] = useState("")
  const [stage, setStage] = useState("Group Stage")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleTournamentChange = (nextTournamentId: string) => {
    setTournamentId(nextTournamentId)
    const nextTeams = teamsByTournament[nextTournamentId] ?? []
    setTeamAId(nextTeams[0]?.id ?? "")
    setTeamBId(nextTeams[1]?.id ?? "")
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)

    if (!tournamentId) {
      setErrorMessage("Create a tournament in Supabase first before posting matches.")
      return
    }
    if (!teamAId || !teamBId || teamAId === teamBId) {
      setErrorMessage("Select two distinct participating teams.")
      return
    }

    const supabase = createClient()
    if (!supabase) return

    setSubmitting(true)
    const { error } = await supabase.from("matches").insert({
      tournament_id: tournamentId,
      team_a_id: teamAId,
      team_b_id: teamBId,
      match_date: new Date(matchDate).toISOString(),
      venue: venue.trim(),
      stage: stage.trim() || "Group Stage",
      description: description.trim() || null,
      status: "upcoming",
    })
    setSubmitting(false)

    if (error) {
      setErrorMessage(error.message)
      toast.error("Failed to post match", { description: error.message })
      return
    }

    toast.success("Upcoming match posted!")
    onOpenChange(false)
    onSuccess?.()
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <CalendarPlus className="size-4" />
            </span>
            {t.tournaments.postMatchModalTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.tournaments.postMatchModalDesc}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {errorMessage && (
            <ErrorBanner
              variant="error"
              title="Cannot post match"
              message={errorMessage}
              onDismiss={() => setErrorMessage(null)}
            />
          )}

          {realTournaments.length === 0 ? (
            <ErrorBanner
              variant="warning"
              title={t.tournaments.needTournamentTitle}
              message={t.tournaments.needTournamentMsg}
            />
          ) : (
            <>
              {teams.length < 2 && (
                <ErrorBanner
                  variant="warning"
                  title={t.tournaments.addTeamBtn}
                  message={t.tournaments.needTeamsMsg}
                />
              )}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.tournaments.tournamentLabel}
                </label>
                <select
                  value={tournamentId}
                  onChange={(e) => handleTournamentChange(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
                >
                  {realTournaments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    {t.tournaments.teamALabel}
                  </label>
                  <select
                    value={teamAId}
                    onChange={(e) => setTeamAId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
                  >
                    <option value="">{t.tournaments.teamALabel}</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    {t.tournaments.teamBLabel}
                  </label>
                  <select
                    value={teamBId}
                    onChange={(e) => setTeamBId(e.target.value)}
                    className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
                  >
                    <option value="">{t.tournaments.teamBLabel}</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    {t.tournaments.matchDateLabel}
                  </label>
                  <Input
                    type="datetime-local"
                    required
                    value={matchDate}
                    onChange={(e) => setMatchDate(e.target.value)}
                    className="h-9 bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    {t.tournaments.stageLabel}
                  </label>
                  <Input
                    required
                    value={stage}
                    onChange={(e) => setStage(e.target.value)}
                    placeholder="Group A, Semi-Final, Final"
                    className="h-9 bg-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.tournaments.venueLabel}
                </label>
                <Input
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Tirilbasa Football Ground, Chaibasa"
                  className="h-9 bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.tournaments.descriptionLabel}
                </label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="..."
                  className="h-9 bg-white"
                />
              </div>
            </>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t.common.cancel}
            </Button>
            {realTournaments.length > 0 && (
              <Button type="submit" disabled={submitting} className="gap-1.5">
                {submitting && <Loader2 className="size-3.5 animate-spin" />}
                {t.tournaments.postMatchBtn}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface EditMatchModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  match: MatchRecord | null
  availableMatches?: MatchRecord[]
  onSuccess?: () => void
}

export function EditMatchModal({
  open,
  onOpenChange,
  match,
  availableMatches = [],
  onSuccess,
}: EditMatchModalProps) {
  const router = useRouter()
  const { t } = useLanguage()
  const editableMatches = availableMatches.filter((m) => !m.isSample)
  const initialMatch = match ?? editableMatches[0] ?? null

  const [selectedId, setSelectedId] = useState(initialMatch?.id ?? "")
  const activeMatch =
    match ?? editableMatches.find((m) => m.id === selectedId) ?? initialMatch

  const [matchDate, setMatchDate] = useState(
    activeMatch ? toDateTimeLocalValue(activeMatch.matchDate) : ""
  )
  const [venue, setVenue] = useState(activeMatch?.venue ?? "")
  const [stage, setStage] = useState(activeMatch?.stage ?? "")
  const [status, setStatus] = useState<MatchStatus>(
    activeMatch?.status ?? "upcoming"
  )
  const [description, setDescription] = useState(activeMatch?.description ?? "")
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const syncFieldsForMatch = (nextMatch: MatchRecord) => {
    setSelectedId(nextMatch.id)
    setMatchDate(toDateTimeLocalValue(nextMatch.matchDate))
    setVenue(nextMatch.venue)
    setStage(nextMatch.stage)
    setStatus(nextMatch.status)
    setDescription(nextMatch.description ?? "")
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!activeMatch) return
    setErrorMessage(null)

    const supabase = createClient()
    if (!supabase) return

    setSubmitting(true)
    const { error } = await supabase
      .from("matches")
      .update({
        match_date: matchDate ? new Date(matchDate).toISOString() : activeMatch.matchDate,
        venue: venue.trim(),
        stage: stage.trim(),
        status,
        description: description.trim() || null,
      })
      .eq("id", activeMatch.id)
    setSubmitting(false)

    if (error) {
      setErrorMessage(error.message)
      toast.error("Failed to update match", { description: error.message })
      return
    }

    toast.success("Match details updated!")
    onOpenChange(false)
    onSuccess?.()
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Edit3 className="size-4" />
            </span>
            {t.tournaments.editMatchModalTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.tournaments.editMatchModalDesc}
          </DialogDescription>
        </DialogHeader>

        {!activeMatch ? (
          <ErrorBanner
            variant="warning"
            title="No editable database matches"
            message="Post an upcoming match in Supabase first to edit its details."
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {errorMessage && (
              <ErrorBanner
                variant="error"
                title="Update failed"
                message={errorMessage}
                onDismiss={() => setErrorMessage(null)}
              />
            )}

            {!match && editableMatches.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Select Match
                </label>
                <select
                  value={activeMatch.id}
                  onChange={(e) => {
                    const found = editableMatches.find(
                      (m) => m.id === e.target.value
                    )
                    if (found) syncFieldsForMatch(found)
                  }}
                  className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
                >
                  {editableMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.teamAName} vs {m.teamBName} ({m.stage})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="rounded-xl bg-surface px-3 py-2 text-xs font-bold text-foreground">
              {activeMatch.teamAName} vs {activeMatch.teamBName}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Match Date &amp; Time
                </label>
                <Input
                  type="datetime-local"
                  required
                  value={matchDate}
                  onChange={(e) => setMatchDate(e.target.value)}
                  className="h-9 bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MatchStatus)}
                  className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
                >
                  <option value="upcoming">{t.status.upcoming}</option>
                  <option value="live">{t.status.live}</option>
                  <option value="completed">{t.status.completed}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.tournaments.venueLabel}
                </label>
                <Input
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="h-9 bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.tournaments.stageLabel}
                </label>
                <Input
                  required
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                  className="h-9 bg-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.tournaments.descriptionLabel}
              </label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-9 bg-white"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={submitting} className="gap-1.5">
                {submitting && <Loader2 className="size-3.5 animate-spin" />}
                {t.common.saveChanges}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

interface UpdateMatchResultModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  match: MatchRecord | null
  availableMatches?: MatchRecord[]
  onSuccess?: () => void
}

export function UpdateMatchResultModal({
  open,
  onOpenChange,
  match,
  availableMatches = [],
  onSuccess,
}: UpdateMatchResultModalProps) {
  const router = useRouter()
  const { t } = useLanguage()
  const editableMatches = availableMatches.filter((m) => !m.isSample)
  const initialMatch = match ?? editableMatches[0] ?? null

  const [selectedId, setSelectedId] = useState(initialMatch?.id ?? "")
  const activeMatch =
    match ?? editableMatches.find((m) => m.id === selectedId) ?? initialMatch

  const [scoreA, setScoreA] = useState(activeMatch?.scoreA ?? 0)
  const [scoreB, setScoreB] = useState(activeMatch?.scoreB ?? 0)
  const [status, setStatus] = useState<MatchStatus>(
    activeMatch?.status ?? "live"
  )
  const [motmPlayer, setMotmPlayer] = useState(activeMatch?.motmPlayer ?? "")

  const [eventPlayer, setEventPlayer] = useState("")
  const [eventTeamId, setEventTeamId] = useState(activeMatch?.teamAId ?? "")
  const [eventMinute, setEventMinute] = useState("")
  const [eventType, setEventType] = useState<MatchEventType>("goal")

  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const syncMatch = (nextMatch: MatchRecord) => {
    setSelectedId(nextMatch.id)
    setScoreA(nextMatch.scoreA)
    setScoreB(nextMatch.scoreB)
    setStatus(nextMatch.status)
    setMotmPlayer(nextMatch.motmPlayer ?? "")
    setEventTeamId(nextMatch.teamAId)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!activeMatch) return
    setErrorMessage(null)

    const supabase = createClient()
    if (!supabase) return

    setSubmitting(true)
    const { error: matchError } = await supabase
      .from("matches")
      .update({
        score_a: Math.max(0, Number(scoreA) || 0),
        score_b: Math.max(0, Number(scoreB) || 0),
        status,
        motm_player: motmPlayer.trim() || null,
      })
      .eq("id", activeMatch.id)

    if (matchError) {
      setSubmitting(false)
      setErrorMessage(matchError.message)
      toast.error("Failed to update match results", {
        description: matchError.message,
      })
      return
    }

    if (eventPlayer.trim() && eventMinute !== "") {
      const { error: eventError } = await supabase.from("match_events").insert({
        match_id: activeMatch.id,
        team_id: eventTeamId || activeMatch.teamAId,
        player_name: eventPlayer.trim(),
        minute: Math.max(0, Number(eventMinute) || 0),
        event_type: eventType,
      })

      if (eventError) {
        setSubmitting(false)
        setErrorMessage(eventError.message)
        return
      }
    }

    setSubmitting(false)
    toast.success("Match scoreboard updated!")
    onOpenChange(false)
    onSuccess?.()
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Trophy className="size-4" />
            </span>
            {t.tournaments.updateResultModalTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.tournaments.updateResultModalDesc}
          </DialogDescription>
        </DialogHeader>

        {!activeMatch ? (
          <ErrorBanner
            variant="warning"
            title="No database matches available"
            message="Post a match in Supabase first to update live scores and events."
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMessage && (
              <ErrorBanner
                variant="error"
                title="Result update failed"
                message={errorMessage}
                onDismiss={() => setErrorMessage(null)}
              />
            )}

            {!match && editableMatches.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Select Match
                </label>
                <select
                  value={activeMatch.id}
                  onChange={(e) => {
                    const found = editableMatches.find(
                      (m) => m.id === e.target.value
                    )
                    if (found) syncMatch(found)
                  }}
                  className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
                >
                  {editableMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.teamAName} vs {m.teamBName} ({m.stage})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {activeMatch.teamAName} Score
                </label>
                <Input
                  type="number"
                  min={0}
                  value={scoreA}
                  onChange={(e) => setScoreA(Number(e.target.value))}
                  className="h-9 bg-white font-mono font-bold"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {activeMatch.teamBName} Score
                </label>
                <Input
                  type="number"
                  min={0}
                  value={scoreB}
                  onChange={(e) => setScoreB(Number(e.target.value))}
                  className="h-9 bg-white font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Match Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MatchStatus)}
                  className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
                >
                  <option value="upcoming">{t.status.upcoming}</option>
                  <option value="live">{t.status.live}</option>
                  <option value="completed">{t.status.completed}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.tournaments.motmLabel}
                </label>
                <Input
                  value={motmPlayer}
                  onChange={(e) => setMotmPlayer(e.target.value)}
                  placeholder={t.tournaments.playerNamePlaceholder}
                  className="h-9 bg-white"
                />
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border bg-surface p-3">
              <p className="text-xs font-bold text-foreground">
                {t.tournaments.addEventLabel}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={eventTeamId || activeMatch.teamAId}
                  onChange={(e) => setEventTeamId(e.target.value)}
                  className="h-8 rounded-lg border border-input bg-white px-2 text-xs"
                >
                  <option value={activeMatch.teamAId}>
                    {activeMatch.teamAName}
                  </option>
                  <option value={activeMatch.teamBId}>
                    {activeMatch.teamBName}
                  </option>
                </select>
                <select
                  value={eventType}
                  onChange={(e) =>
                    setEventType(e.target.value as MatchEventType)
                  }
                  className="h-8 rounded-lg border border-input bg-white px-2 text-xs"
                >
                  <option value="goal">{t.tournaments.goalEvent}</option>
                  <option value="card">{t.tournaments.cardEvent}</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Input
                  value={eventPlayer}
                  onChange={(e) => setEventPlayer(e.target.value)}
                  placeholder={t.tournaments.playerNamePlaceholder}
                  className="col-span-2 h-8 bg-white text-xs"
                />
                <Input
                  type="number"
                  min={0}
                  value={eventMinute}
                  onChange={(e) => setEventMinute(e.target.value)}
                  placeholder={t.tournaments.minutePlaceholder}
                  className="h-8 bg-white text-xs"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={submitting} className="gap-1.5">
                {submitting && <Loader2 className="size-3.5 animate-spin" />}
                {t.tournaments.saveResults}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
