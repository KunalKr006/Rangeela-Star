"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Edit3,
  Loader2,
  Megaphone,
  Plus,
  Trash2,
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { MediaUploader } from "@/components/shared/media-uploader"
import { TeamCrest } from "@/components/tournaments/team-crest"
import { useLanguage } from "@/components/i18n/language-provider"
import { createClient } from "@/lib/supabase/client"
import {
  formatMatchDateTime,
  formatTournamentDateRange,
  type TournamentCardRecord,
  type TournamentTeamItem,
} from "@/lib/tournament-types"
import type {
  AnnouncementRow,
  RegistrationStatus,
  TournamentStatus,
} from "@/types/database"

function toDateTimeLocal(iso: string): string {
  try {
    const d = new Date(iso)
    const pad = (n: number) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  } catch {
    return ""
  }
}

export function TournamentsManager({
  tournaments,
  setTournaments,
  adminUserId,
}: {
  tournaments: TournamentCardRecord[]
  setTournaments: React.Dispatch<React.SetStateAction<TournamentCardRecord[]>>
  adminUserId: string
}) {
  const router = useRouter()
  const { t } = useLanguage()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<TournamentCardRecord | null>(null)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [venue, setVenue] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [status, setStatus] = useState<TournamentStatus>("upcoming")
  const [regStatus, setRegStatus] = useState<RegistrationStatus>("open")
  const [entryFee, setEntryFee] = useState("0")
  const [posterUrl, setPosterUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const openCreate = () => {
    setEditing(null)
    setName("")
    setDescription("")
    setVenue("")
    setStartDate("")
    setEndDate("")
    setStatus("upcoming")
    setRegStatus("open")
    setEntryFee("0")
    setPosterUrl(null)
    setModalOpen(true)
  }

  const openEdit = (t: TournamentCardRecord) => {
    setEditing(t)
    setName(t.name)
    setDescription(t.description ?? "")
    setVenue(t.venue)
    setStartDate(toDateTimeLocal(t.startDate))
    setEndDate(toDateTimeLocal(t.endDate))
    setStatus(t.status)
    setRegStatus(t.registrationStatus)
    setEntryFee(String(t.entryFee))
    setPosterUrl(t.posterUrl ?? t.bannerUrl)
    setModalOpen(true)
  }

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    const supabase = createClient()
    if (!supabase) return

    setSaving(true)
    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      venue: venue.trim(),
      start_date: new Date(startDate).toISOString(),
      end_date: new Date(endDate).toISOString(),
      status,
      registration_status: regStatus,
      entry_fee: Math.max(0, Number(entryFee) || 0),
      poster_url: posterUrl,
      banner_url: posterUrl,
    }

    if (editing) {
      const { data: updated, error } = await supabase
        .from("tournaments")
        .update(payload)
        .eq("id", editing.id)
        .select("*")
        .single()
      setSaving(false)

      if (error || !updated) {
        toast.error("Failed to update tournament", {
          description: error?.message,
        })
        return
      }

      setTournaments((prev) =>
        prev.map((item) =>
          item.id === editing.id
            ? {
                ...item,
                name: updated.name,
                description: updated.description,
                posterUrl: updated.poster_url,
                bannerUrl: updated.banner_url,
                startDate: updated.start_date,
                endDate: updated.end_date,
                venue: updated.venue,
                status: updated.status,
                registrationStatus: updated.registration_status,
                entryFee: Number(updated.entry_fee),
              }
            : item
        )
      )
      toast.success("Tournament updated")
    } else {
      const { data: created, error } = await supabase
        .from("tournaments")
        .insert({ ...payload, created_by: adminUserId })
        .select("*")
        .single()
      setSaving(false)

      if (error || !created) {
        toast.error("Failed to create tournament", {
          description: error?.message,
        })
        return
      }

      setTournaments((prev) => [
        {
          id: created.id,
          name: created.name,
          description: created.description,
          posterUrl: created.poster_url,
          bannerUrl: created.banner_url,
          startDate: created.start_date,
          endDate: created.end_date,
          venue: created.venue,
          status: created.status,
          registrationStatus: created.registration_status,
          entryFee: Number(created.entry_fee),
          teamCount: 0,
        },
        ...prev,
      ])
      toast.success("Tournament created!")
    }

    setModalOpen(false)
    router.refresh()
  }

  const handleDelete = async (id: string, tournamentName: string) => {
    const supabase = createClient()
    if (!supabase) return

    const { error } = await supabase.from("tournaments").delete().eq("id", id)
    if (error) {
      toast.error("Delete failed", { description: error.message })
      return
    }
    setTournaments((prev) => prev.filter((item) => item.id !== id))
    toast.success(`Deleted tournament: ${tournamentName}`)
    router.refresh()
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-surface px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-extrabold">
          <Trophy className="size-4 text-primary-hover" />
          {t.admin.tournamentsTitle} ({tournaments.length})
        </CardTitle>
        <Button type="button" size="sm" onClick={openCreate} className="gap-1.5">
          <Plus className="size-3.5" />
          {t.admin.newTournament}
        </Button>
      </CardHeader>

      <CardContent className="space-y-3 p-5">
        {tournaments.length > 0 ? (
          tournaments.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface/60 p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant={
                      item.status === "ongoing"
                        ? "live"
                        : item.status === "completed"
                          ? "completed"
                          : "highlight"
                    }
                    className="capitalize"
                  >
                    {t.status[item.status]}
                  </Badge>
                  <Badge variant="open" className="capitalize">
                    {t.tournaments.registrationLabel}: {t.status[item.registrationStatus]}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatTournamentDateRange(item.startDate, item.endDate)}
                  </span>
                </div>
                <p className="text-sm font-bold text-foreground">{item.name}</p>
                <p className="text-xs text-muted-foreground">{item.venue}</p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => openEdit(item)}
                  className="gap-1 bg-white"
                >
                  <Edit3 className="size-3" />
                  {t.common.edit}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="destructive"
                  onClick={() => handleDelete(item.id, item.name)}
                  className="gap-1"
                >
                  <Trash2 className="size-3" />
                  {t.common.delete}
                </Button>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            {t.admin.noTournaments}
          </p>
        )}
      </CardContent>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold">
              {editing ? "Edit Tournament" : "Create Tournament"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Manage tournament schedule, registration status, and R2 poster.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <Input
              required
              placeholder="Tournament name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              required
              placeholder="Venue address"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
            />
            <textarea
              rows={2}
              placeholder="Description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Start Date</label>
                <Input
                  type="datetime-local"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">End Date</label>
                <Input
                  type="datetime-local"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TournamentStatus)}
                className="h-9 rounded-lg border border-input bg-white px-2 text-xs"
              >
                <option value="upcoming">{t.status.upcoming}</option>
                <option value="ongoing">{t.status.ongoing}</option>
                <option value="completed">{t.status.completed}</option>
              </select>
              <select
                value={regStatus}
                onChange={(e) =>
                  setRegStatus(e.target.value as RegistrationStatus)
                }
                className="h-9 rounded-lg border border-input bg-white px-2 text-xs"
              >
                <option value="open">{t.status.open}</option>
                <option value="full">{t.status.full}</option>
                <option value="closed">{t.status.closed}</option>
              </select>
              <Input
                type="number"
                min={0}
                placeholder="Fee"
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <MediaUploader
              folder="tournaments/"
              accept="image"
              label="Tournament Poster / Banner"
              value={posterUrl}
              onUploadComplete={(res) => setPosterUrl(res.publicUrl)}
              onRemove={() => setPosterUrl(null)}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="gap-1.5">
                {saving && <Loader2 className="size-3.5 animate-spin" />}
                {editing ? t.common.saveChanges : t.admin.newTournament}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

export function TeamsManager({
  teams,
  setTeams,
  tournaments,
}: {
  teams: TournamentTeamItem[]
  setTeams: React.Dispatch<React.SetStateAction<TournamentTeamItem[]>>
  tournaments: TournamentCardRecord[]
}) {
  const router = useRouter()
  const { t } = useLanguage()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<TournamentTeamItem | null>(null)
  const [tournamentId, setTournamentId] = useState(tournaments[0]?.id ?? "")
  const [name, setName] = useState("")
  const [captainName, setCaptainName] = useState("")
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const tournamentNameMap = new Map(tournaments.map((t) => [t.id, t.name]))

  const openCreate = () => {
    setEditing(null)
    setTournamentId(tournaments[0]?.id ?? "")
    setName("")
    setCaptainName("")
    setLogoUrl(null)
    setModalOpen(true)
  }

  const openEdit = (team: TournamentTeamItem) => {
    setEditing(team)
    setTournamentId(team.tournamentId)
    setName(team.name)
    setCaptainName(team.captainName)
    setLogoUrl(team.logoUrl)
    setModalOpen(true)
  }

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!tournamentId) {
      toast.error("Create a tournament first before adding teams.")
      return
    }
    const supabase = createClient()
    if (!supabase) return

    setSaving(true)
    if (editing) {
      const { data: updated, error } = await supabase
        .from("teams")
        .update({
          tournament_id: tournamentId,
          name: name.trim(),
          captain_name: captainName.trim(),
          logo_url: logoUrl,
        })
        .eq("id", editing.id)
        .select("*")
        .single()
      setSaving(false)
      if (error || !updated) {
        toast.error("Failed to update team", { description: error?.message })
        return
      }
      setTeams((prev) =>
        prev.map((item) =>
          item.id === editing.id
            ? {
                id: updated.id,
                tournamentId: updated.tournament_id,
                name: updated.name,
                captainName: updated.captain_name,
                logoUrl: updated.logo_url,
              }
            : item
        )
      )
      toast.success("Team updated")
    } else {
      const { data: created, error } = await supabase
        .from("teams")
        .insert({
          tournament_id: tournamentId,
          name: name.trim(),
          captain_name: captainName.trim(),
          logo_url: logoUrl,
        })
        .select("*")
        .single()
      setSaving(false)
      if (error || !created) {
        toast.error("Failed to add team", { description: error?.message })
        return
      }
      setTeams((prev) => [
        {
          id: created.id,
          tournamentId: created.tournament_id,
          name: created.name,
          captainName: created.captain_name,
          logoUrl: created.logo_url,
        },
        ...prev,
      ])
      toast.success("Team added!")
    }

    setModalOpen(false)
    router.refresh()
  }

  const handleDelete = async (id: string, teamName: string) => {
    const supabase = createClient()
    if (!supabase) return
    const { error } = await supabase.from("teams").delete().eq("id", id)
    if (error) {
      toast.error("Delete failed", { description: error.message })
      return
    }
    setTeams((prev) => prev.filter((t) => t.id !== id))
    toast.success(`Removed team: ${teamName}`)
    router.refresh()
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-surface px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-extrabold">
          <Users className="size-4 text-primary-hover" />
          {t.admin.teamsTitle} ({teams.length})
        </CardTitle>
        <Button type="button" size="sm" onClick={openCreate} className="gap-1.5">
          <Plus className="size-3.5" />
          {t.admin.addTeam}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 p-5">
        {teams.length > 0 ? (
          teams.map((team) => (
            <div
              key={team.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface/60 p-3.5 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3">
                <TeamCrest
                  name={team.name}
                  logoUrl={team.logoUrl}
                  size="md"
                />
                <div>
                  <p className="text-sm font-bold text-foreground">{team.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.tournaments.captain}: {team.captainName} ·{" "}
                    {tournamentNameMap.get(team.tournamentId) ?? "Tournament"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => openEdit(team)}
                  className="gap-1 bg-white"
                >
                  <Edit3 className="size-3" />
                  {t.common.edit}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="destructive"
                  onClick={() => handleDelete(team.id, team.name)}
                  className="gap-1"
                >
                  <Trash2 className="size-3" />
                  {t.common.delete}
                </Button>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            {t.admin.noTeams}
          </p>
        )}
      </CardContent>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="border-border bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold">
              {editing ? "Edit Team" : "Add Participating Team"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3.5">
            <select
              required
              value={tournamentId}
              onChange={(e) => setTournamentId(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
            >
              <option value="">Select tournament</option>
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <Input
              required
              placeholder="Team name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              required
              placeholder="Captain name"
              value={captainName}
              onChange={(e) => setCaptainName(e.target.value)}
            />
            <MediaUploader
              folder="tournaments/"
              accept="image"
              label="Team Logo (Optional)"
              value={logoUrl}
              onUploadComplete={(res) => setLogoUrl(res.publicUrl)}
              onRemove={() => setLogoUrl(null)}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="gap-1.5">
                {saving && <Loader2 className="size-3.5 animate-spin" />}
                {t.common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

export function AnnouncementsManager({
  announcements,
  setAnnouncements,
  tournaments,
}: {
  announcements: AnnouncementRow[]
  setAnnouncements: React.Dispatch<React.SetStateAction<AnnouncementRow[]>>
  tournaments: TournamentCardRecord[]
}) {
  const router = useRouter()
  const { t } = useLanguage()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<AnnouncementRow | null>(null)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [tournamentId, setTournamentId] = useState("")
  const [saving, setSaving] = useState(false)

  const openCreate = () => {
    setEditing(null)
    setTitle("")
    setBody("")
    setTournamentId("")
    setModalOpen(true)
  }

  const openEdit = (ann: AnnouncementRow) => {
    setEditing(ann)
    setTitle(ann.title)
    setBody(ann.body)
    setTournamentId(ann.tournament_id ?? "")
    setModalOpen(true)
  }

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    const supabase = createClient()
    if (!supabase) return

    setSaving(true)
    const payload = {
      title: title.trim(),
      body: body.trim(),
      tournament_id: tournamentId || null,
    }

    if (editing) {
      const { data: updated, error } = await supabase
        .from("announcements")
        .update(payload)
        .eq("id", editing.id)
        .select("*")
        .single()
      setSaving(false)
      if (error || !updated) {
        toast.error("Failed to update announcement", {
          description: error?.message,
        })
        return
      }
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === editing.id ? updated : a))
      )
      toast.success("Announcement updated")
    } else {
      const { data: created, error } = await supabase
        .from("announcements")
        .insert(payload)
        .select("*")
        .single()
      setSaving(false)
      if (error || !created) {
        toast.error("Failed to publish announcement", {
          description: error?.message,
        })
        return
      }
      setAnnouncements((prev) => [created, ...prev])
      toast.success("Announcement published!")
    }

    setModalOpen(false)
    router.refresh()
  }

  const handleDelete = async (id: string) => {
    const supabase = createClient()
    if (!supabase) return
    const { error } = await supabase.from("announcements").delete().eq("id", id)
    if (error) {
      toast.error("Delete failed", { description: error.message })
      return
    }
    setAnnouncements((prev) => prev.filter((a) => a.id !== id))
    toast.success("Announcement deleted")
    router.refresh()
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-surface px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-extrabold">
          <Megaphone className="size-4 text-primary-hover" />
          {t.admin.announcementsTitle} ({announcements.length})
        </CardTitle>
        <Button type="button" size="sm" onClick={openCreate} className="gap-1.5">
          <Plus className="size-3.5" />
          {t.admin.postAnnouncement}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 p-5">
        {announcements.length > 0 ? (
          announcements.map((ann) => (
            <div
              key={ann.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface/60 p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">{ann.title}</p>
                <p className="text-xs text-muted-foreground">{ann.body}</p>
                <p className="text-[11px] text-muted-foreground">
                  {formatMatchDateTime(ann.created_at)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => openEdit(ann)}
                  className="gap-1 bg-white"
                >
                  <Edit3 className="size-3" />
                  {t.common.edit}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="destructive"
                  onClick={() => handleDelete(ann.id)}
                  className="gap-1"
                >
                  <Trash2 className="size-3" />
                  {t.common.delete}
                </Button>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            {t.admin.noAnnouncements}
          </p>
        )}
      </CardContent>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="border-border bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold">
              {editing ? "Edit Announcement" : "New Global / Tournament Announcement"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <Input
              required
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              rows={3}
              required
              placeholder="Announcement body..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <select
              value={tournamentId}
              onChange={(e) => setTournamentId(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
            >
              <option value="">Global Announcement (All Users)</option>
              {tournaments.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="gap-1.5">
                {saving && <Loader2 className="size-3.5 animate-spin" />}
                {t.common.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
