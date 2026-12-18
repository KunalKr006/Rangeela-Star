"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Megaphone, Plus, Trophy, Users } from "lucide-react"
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
import { MediaUploader } from "@/components/shared/media-uploader"
import { useAuth } from "@/components/auth/auth-provider"
import { useLanguage } from "@/components/i18n/language-provider"
import { createClient } from "@/lib/supabase/client"
import type {
  AnnouncementRecord,
  TournamentCardRecord,
  TournamentTeamItem,
} from "@/lib/tournament-types"
import type { RegistrationStatus, TournamentStatus } from "@/types/database"

interface CreateTournamentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated?: (tournament: TournamentCardRecord) => void
}

export function CreateTournamentModal({
  open,
  onOpenChange,
  onCreated,
}: CreateTournamentModalProps) {
  const router = useRouter()
  const { user, profile } = useAuth()
  const { t } = useLanguage()
  const isOrganizerOrAdmin =
    profile?.role === "organizer" || profile?.role === "admin"

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [venue, setVenue] = useState("Tirilbasa Football Ground, Chaibasa")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [status, setStatus] = useState<TournamentStatus>("upcoming")
  const [regStatus, setRegStatus] = useState<RegistrationStatus>("open")
  const [entryFee, setEntryFee] = useState("0")
  const [posterUrl, setPosterUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isOrganizerOrAdmin || !user) return
    setErrorMsg(null)

    const supabase = createClient()
    if (!supabase) return

    setSaving(true)
    const { data: created, error } = await supabase
      .from("tournaments")
      .insert({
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
        created_by: user.id,
      })
      .select("*")
      .single()
    setSaving(false)

    if (error || !created) {
      const msg = error?.message || "Failed to create tournament."
      setErrorMsg(msg)
      toast.error(msg)
      return
    }

    onCreated?.({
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
      entryFee: Number(created.entry_fee ?? 0),
      teamCount: 0,
      isSample: false,
    })

    toast.success("Tournament created!")
    setName("")
    setDescription("")
    setStartDate("")
    setEndDate("")
    setEntryFee("0")
    setPosterUrl(null)
    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Trophy className="size-4" />
            </span>
            {t.tournaments.createTournamentTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.tournaments.createTournamentDesc}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {errorMsg && (
            <ErrorBanner
              variant="error"
              title="Cannot create tournament"
              message={errorMsg}
              onDismiss={() => setErrorMsg(null)}
            />
          )}

          <Input
            required
            placeholder="Tournament name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            required
            placeholder="Tirilbasa Football Ground, Chaibasa"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
          />
          <textarea
            rows={2}
            placeholder={t.tournaments.descriptionLabel}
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
              placeholder="Fee (₹)"
              value={entryFee}
              onChange={(e) => setEntryFee(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <MediaUploader
            folder="tournaments/"
            accept="image"
            label="Tournament Poster (Optional)"
            value={posterUrl}
            onUploadComplete={(res) => setPosterUrl(res.publicUrl)}
            onRemove={() => setPosterUrl(null)}
          />

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={saving} className="gap-1.5">
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Plus className="size-3.5" />
              )}
              {t.tournaments.newTournamentBtn}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface AddTeamModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tournaments: TournamentCardRecord[]
  defaultTournamentId?: string
  onCreated?: (team: TournamentTeamItem) => void
}

export function AddTeamModal({
  open,
  onOpenChange,
  tournaments,
  defaultTournamentId,
  onCreated,
}: AddTeamModalProps) {
  const router = useRouter()
  const { profile } = useAuth()
  const { t } = useLanguage()
  const isOrganizerOrAdmin =
    profile?.role === "organizer" || profile?.role === "admin"

  const realTournaments = tournaments.filter((item) => !item.isSample)
  const [tournamentId, setTournamentId] = useState(
    defaultTournamentId ?? realTournaments[0]?.id ?? ""
  )
  const [name, setName] = useState("")
  const [captainName, setCaptainName] = useState("")
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isOrganizerOrAdmin) return
    setErrorMsg(null)

    const targetTournamentId = defaultTournamentId ?? tournamentId
    if (!targetTournamentId) {
      setErrorMsg(t.tournaments.needTournamentMsg)
      return
    }

    const supabase = createClient()
    if (!supabase) return

    setSaving(true)
    const { data: created, error } = await supabase
      .from("teams")
      .insert({
        tournament_id: targetTournamentId,
        name: name.trim(),
        captain_name: captainName.trim(),
        logo_url: logoUrl,
      })
      .select("*")
      .single()
    setSaving(false)

    if (error || !created) {
      const msg = error?.message || "Could not add team."
      setErrorMsg(msg)
      toast.error(msg)
      return
    }

    onCreated?.({
      id: created.id,
      tournamentId: created.tournament_id,
      name: created.name,
      captainName: created.captain_name,
      logoUrl: created.logo_url,
    })

    toast.success(`Added ${created.name}`)
    setName("")
    setCaptainName("")
    setLogoUrl(null)
    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Users className="size-4" />
            </span>
            {t.tournaments.addTeamTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.tournaments.addTeamDesc}
          </DialogDescription>
        </DialogHeader>

        {realTournaments.length === 0 && !defaultTournamentId ? (
          <ErrorBanner
            variant="warning"
            title={t.tournaments.needTournamentTitle}
            message={t.tournaments.needTournamentMsg}
          />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {errorMsg && (
              <ErrorBanner
                variant="error"
                title="Cannot add team"
                message={errorMsg}
                onDismiss={() => setErrorMsg(null)}
              />
            )}

            {!defaultTournamentId && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.tournaments.tournamentLabel}
                </label>
                <select
                  required
                  value={tournamentId}
                  onChange={(e) => setTournamentId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
                >
                  {realTournaments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <Input
              required
              placeholder="Team name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              required
              placeholder={t.tournaments.captain}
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
                onClick={() => onOpenChange(false)}
              >
                {t.common.cancel}
              </Button>
              <Button type="submit" disabled={saving} className="gap-1.5">
                {saving && <Loader2 className="size-3.5 animate-spin" />}
                {t.tournaments.addTeamBtn}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

interface PostAnnouncementModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tournaments: TournamentCardRecord[]
  defaultTournamentId?: string
  onCreated?: (announcement: AnnouncementRecord) => void
}

export function PostAnnouncementModal({
  open,
  onOpenChange,
  tournaments,
  defaultTournamentId,
  onCreated,
}: PostAnnouncementModalProps) {
  const router = useRouter()
  const { profile } = useAuth()
  const { t } = useLanguage()
  const isOrganizerOrAdmin =
    profile?.role === "organizer" || profile?.role === "admin"

  const realTournaments = tournaments.filter((item) => !item.isSample)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [tournamentId, setTournamentId] = useState(defaultTournamentId ?? "")
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isOrganizerOrAdmin) return
    setErrorMsg(null)

    const supabase = createClient()
    if (!supabase) return

    setSaving(true)
    const { data: created, error } = await supabase
      .from("announcements")
      .insert({
        title: title.trim(),
        body: body.trim(),
        tournament_id: (defaultTournamentId ?? tournamentId) || null,
      })
      .select("*")
      .single()
    setSaving(false)

    if (error || !created) {
      const msg = error?.message || "Could not post announcement."
      setErrorMsg(msg)
      toast.error(msg)
      return
    }

    onCreated?.({
      id: created.id,
      title: created.title,
      body: created.body,
      tournamentId: created.tournament_id,
      matchId: created.match_id,
      createdAt: created.created_at,
    })

    toast.success("Announcement published!")
    setTitle("")
    setBody("")
    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-white sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Megaphone className="size-4" />
            </span>
            {t.tournaments.postAnnouncementTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.tournaments.postAnnouncementDesc}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {errorMsg && (
            <ErrorBanner
              variant="error"
              title="Cannot publish announcement"
              message={errorMsg}
              onDismiss={() => setErrorMsg(null)}
            />
          )}

          <Input
            required
            placeholder={t.tournaments.announcementTitlePlaceholder}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            rows={3}
            required
            placeholder={t.tournaments.announcementBodyPlaceholder}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-xl border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />

          {!defaultTournamentId && (
            <select
              value={tournamentId}
              onChange={(e) => setTournamentId(e.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm"
            >
              <option value="">{t.tournaments.globalAnnouncement}</option>
              {realTournaments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={saving} className="gap-1.5">
              {saving && <Loader2 className="size-3.5 animate-spin" />}
              {t.tournaments.postAnnouncementBtn}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
