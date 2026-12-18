"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  Award,
  Calendar,
  Edit3,
  Film,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Megaphone,
  Plus,
  ShieldAlert,
  ShieldCheck,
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
import { MediaUploader } from "@/components/shared/media-uploader"
import { MatchStatusBadge } from "@/components/tournaments/match-card"
import {
  EditMatchModal,
  UpdateMatchResultModal,
} from "@/components/tournaments/organizer-match-modals"
import { TeamCrest } from "@/components/tournaments/team-crest"
import { useAuth } from "@/components/auth/auth-provider"
import { useLanguage } from "@/components/i18n/language-provider"
import { useRealtimeMatches } from "@/hooks/use-realtime-matches"
import { createClient } from "@/lib/supabase/client"
import {
  formatMatchDateTime,
  type AnnouncementRecord,
  type MatchDetailPagePayload,
  type MatchEventRecord,
  type MediaGalleryItem,
} from "@/lib/tournament-types"

export function MatchDetailView({ data }: { data: MatchDetailPagePayload }) {
  const router = useRouter()
  const { user, profile } = useAuth()
  const { t } = useLanguage()
  const isOrganizerOrAdmin =
    profile?.role === "organizer" || profile?.role === "admin"

  const { teams } = data
  const [match, setMatch] = useState(data.match)
  const [events, setEvents] = useState<MatchEventRecord[]>(data.events)
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>(
    data.announcements
  )

  useRealtimeMatches({
    matchId: match.id,
    enabled: !match.isSample,
    onMatchChange: (eventType, updated) => {
      if (eventType === "DELETE") return
      setMatch((prev) => ({
        ...prev,
        scoreA: updated.score_a,
        scoreB: updated.score_b,
        status: updated.status,
        motmPlayer: updated.motm_player,
        venue: updated.venue,
        stage: updated.stage,
        matchDate: updated.match_date,
        description: updated.description,
      }))
    },
    onMatchEventInsert: (eventRow) => {
      const teamName =
        eventRow.team_id === match.teamAId
          ? match.teamAName
          : eventRow.team_id === match.teamBId
            ? match.teamBName
            : "Team"
      setEvents((prev) => {
        if (prev.some((e) => e.id === eventRow.id)) return prev
        return [
          ...prev,
          {
            id: eventRow.id,
            matchId: eventRow.match_id,
            teamId: eventRow.team_id,
            teamName,
            playerName: eventRow.player_name,
            minute: eventRow.minute,
            eventType: eventRow.event_type,
          },
        ].sort((a, b) => a.minute - b.minute)
      })
    },
  })
  const [gallery, setGallery] = useState<MediaGalleryItem[]>(data.gallery)

  const [editOpen, setEditOpen] = useState(false)
  const [resultOpen, setResultOpen] = useState(false)
  const [announcementOpen, setAnnouncementOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [lightboxItem, setLightboxItem] = useState<MediaGalleryItem | null>(null)

  const [annTitle, setAnnTitle] = useState("")
  const [annBody, setAnnBody] = useState("")
  const [postingAnn, setPostingAnn] = useState(false)

  const teamAInfo = teams.find((t) => t.id === match.teamAId)
  const teamBInfo = teams.find((t) => t.id === match.teamBId)

  const handlePostAnnouncement = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isOrganizerOrAdmin) return
    if (match.isSample) {
      setAnnouncements((prev) => [
        {
          id: `local-ann-${Date.now()}`,
          title: annTitle.trim(),
          body: annBody.trim(),
          tournamentId: match.tournamentId,
          matchId: match.id,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ])
      setAnnTitle("")
      setAnnBody("")
      setAnnouncementOpen(false)
      toast.success("Match announcement added (preview)")
      return
    }

    const supabase = createClient()
    if (!supabase) return

    setPostingAnn(true)
    const { data: inserted, error } = await supabase
      .from("announcements")
      .insert({
        title: annTitle.trim(),
        body: annBody.trim(),
        tournament_id: match.tournamentId,
        match_id: match.id,
      })
      .select("*")
      .single()
    setPostingAnn(false)

    if (error || !inserted) {
      toast.error("Failed to post announcement", {
        description: error?.message,
      })
      return
    }

    setAnnouncements((prev) => [
      {
        id: inserted.id,
        title: inserted.title,
        body: inserted.body,
        tournamentId: inserted.tournament_id,
        matchId: inserted.match_id,
        createdAt: inserted.created_at,
      },
      ...prev,
    ])
    setAnnTitle("")
    setAnnBody("")
    setAnnouncementOpen(false)
    toast.success("Match announcement published!")
    router.refresh()
  }

  const handleMatchMediaUpload = async (
    publicUrl: string,
    mediaType: "image" | "video",
    filename: string
  ) => {
    if (!isOrganizerOrAdmin) return
    if (!user || match.isSample) {
      setGallery((prev) => [
        {
          id: `local-media-${Date.now()}`,
          mediaUrl: publicUrl,
          mediaType: mediaType === "video" ? "video" : "photo",
          caption: `${match.teamAName} vs ${match.teamBName} · ${filename}`,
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
        tournament_id: match.tournamentId,
        content: `${match.teamAName} vs ${match.teamBName} (${match.stage}) · ${filename}`,
        media_url: publicUrl,
        media_type: dbMediaType,
        is_featured: true,
      })
      .select("*")
      .single()

    if (error || !inserted) {
      toast.error("Uploaded to R2, but failed to link match gallery item", {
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
        authorName: profile?.full_name || "Organizer",
        createdAt: inserted.created_at,
      },
      ...prev,
    ])
    setUploadOpen(false)
    toast.success("Match media added!")
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="gap-1.5 bg-white">
            <Link href={`/tournaments/${match.tournamentId}`}>
              <ArrowLeft className="size-4" />
              {t.common.backToTournament}
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/tournaments">{t.common.allTournaments}</Link>
          </Button>
        </div>
        <MatchStatusBadge status={match.status} />
      </div>

      {/* Organizer-only Edit & Update Controls */}
      {isOrganizerOrAdmin && (
        <Card className="border-primary/50 bg-highlight/75 py-0 shadow-xs">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-primary-hover" />
                <span className="text-xs font-extrabold tracking-wider text-foreground uppercase">
                  {t.match.organizerPanelTitle}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {match.isSample
                  ? t.match.sampleHint
                  : t.match.organizerPanelHint}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={Boolean(match.isSample)}
                onClick={() => setEditOpen(true)}
                className="gap-1 bg-white"
              >
                <Edit3 className="size-3.5" />
                {t.match.editDetails}
              </Button>
              <Button
                type="button"
                size="xs"
                disabled={Boolean(match.isSample)}
                onClick={() => setResultOpen(true)}
                className="gap-1"
              >
                <Trophy className="size-3.5" />
                {t.match.updateScoreEvents}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => setAnnouncementOpen(true)}
                className="gap-1 bg-white"
              >
                <Megaphone className="size-3.5 text-primary-hover" />
                {t.match.announcementBtn}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => setUploadOpen(true)}
                className="gap-1 bg-white"
              >
                <Plus className="size-3.5" />
                {t.match.uploadMediaBtn}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Scoreboard Header */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border bg-white py-0 shadow-xs">
          <CardHeader className="border-b border-border bg-gradient-to-r from-highlight/80 via-white to-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="bg-white">
                  {match.stage}
                </Badge>
                <Link
                  href={`/tournaments/${match.tournamentId}`}
                  className="text-xs font-bold text-foreground hover:underline hover:decoration-primary hover:decoration-2"
                >
                  {match.tournamentName}
                </Link>
              </div>
              <MatchStatusBadge status={match.status} />
            </div>

            <div className="mt-5 grid grid-cols-3 items-center gap-3 text-center">
              <div className="flex flex-col items-center gap-2">
                <TeamCrest
                  name={match.teamAName}
                  logoUrl={match.teamALogoUrl}
                  size="lg"
                />
                <p className="text-sm font-extrabold text-foreground sm:text-lg">
                  {match.teamAName}
                </p>
              </div>

              <div className="flex flex-col items-center gap-1">
                {match.status === "upcoming" ? (
                  <span className="rounded-2xl border border-border bg-white px-4 py-2 font-mono text-lg font-extrabold text-muted-foreground sm:text-2xl">
                    VS
                  </span>
                ) : (
                  <span className="rounded-2xl bg-primary px-4 py-2 font-mono text-2xl font-extrabold text-primary-foreground shadow-xs sm:text-4xl">
                    {match.scoreA} - {match.scoreB}
                  </span>
                )}
                <span className="text-[11px] font-semibold text-muted-foreground uppercase">
                  {match.status === "upcoming"
                    ? t.match.scheduledKickoff
                    : match.status === "live"
                      ? t.match.liveScore
                      : t.match.finalScore}
                </span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <TeamCrest
                  name={match.teamBName}
                  logoUrl={match.teamBLogoUrl}
                  size="lg"
                />
                <p className="text-sm font-extrabold text-foreground sm:text-lg">
                  {match.teamBName}
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 p-5 sm:p-6">
            {match.description && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {match.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-4 text-primary-hover" />
                {formatMatchDateTime(match.matchDate)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 text-primary-hover" />
                {match.venue}
              </span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Man of the Match Highlight Card */}
      {match.motmPlayer && (
        <Card className="border-status-award/40 bg-status-award-bg/70 py-0 shadow-xs">
          <CardContent className="flex items-center gap-4 p-4 sm:p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-status-award text-white shadow-xs">
              <Award className="size-6" />
            </span>
            <div>
              <p className="text-xs font-extrabold tracking-wider text-status-award-foreground uppercase">
                {t.match.motmTitle}
              </p>
              <p className="text-base font-extrabold text-foreground sm:text-lg">
                {match.motmPlayer}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Events Timeline & Gallery */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="overflow-hidden border-border bg-white py-0 shadow-xs">
            <CardHeader className="border-b border-border bg-surface px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm font-extrabold">
                <Trophy className="size-4 text-primary-hover" />
                {t.match.eventsTimelineTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {events.length > 0 ? (
                events.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-lg bg-highlight px-2.5 py-1 font-mono text-xs font-extrabold text-foreground">
                        {evt.minute}&apos;
                      </span>
                      <div>
                        <p className="font-bold text-foreground">
                          {evt.playerName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {evt.teamName}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={evt.eventType === "goal" ? "open" : "alert"}
                      className="gap-1 capitalize"
                    >
                      {evt.eventType === "card" && (
                        <ShieldAlert className="size-3" />
                      )}
                      {evt.eventType}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="px-5 py-6 text-sm text-muted-foreground">
                  {t.match.noEventsYet}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-border bg-white py-0 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-surface px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm font-extrabold">
                <ImageIcon className="size-4 text-primary-hover" />
                {t.match.photosVideosTitle} ({gallery.length})
              </CardTitle>
              {isOrganizerOrAdmin && (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setUploadOpen(true)}
                  className="gap-1 bg-white"
                >
                  <Plus className="size-3" />
                  {t.common.add}
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-4">
              {gallery.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {gallery.map((item) => (
                    <div
                      key={item.id}
                      className="overflow-hidden rounded-xl border border-border bg-surface"
                    >
                      <div className="relative aspect-video">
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
                      <p className="line-clamp-2 p-2.5 text-xs text-foreground">
                        {item.caption}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t.match.noMediaYet}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Team Info & Announcements */}
        <div className="space-y-6 lg:col-span-5">
          <Card className="overflow-hidden border-border bg-white py-0 shadow-xs">
            <CardHeader className="border-b border-border bg-surface px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm font-extrabold">
                <Users className="size-4 text-primary-hover" />
                {t.match.teamInfoTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-4">
              {[
                {
                  label: t.match.homeSide,
                  name: match.teamAName,
                  logoUrl: match.teamALogoUrl,
                  captain: teamAInfo?.captainName ?? match.teamACaptain,
                },
                {
                  label: t.match.awaySide,
                  name: match.teamBName,
                  logoUrl: match.teamBLogoUrl,
                  captain: teamBInfo?.captainName ?? match.teamBCaptain,
                },
              ].map((side) => (
                <div
                  key={side.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface/60 p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TeamCrest
                      name={side.name}
                      logoUrl={side.logoUrl}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                        {side.label}
                      </p>
                      <p className="truncate text-sm font-bold text-foreground">
                        {side.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {t.tournaments.captain}: {side.captain || t.match.tba}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-border bg-white py-0 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-surface px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm font-extrabold">
                <Megaphone className="size-4 text-primary-hover" />
                {t.match.announcementsTitle}
              </CardTitle>
              <Badge variant="highlight">{announcements.length}</Badge>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {announcements.length > 0 ? (
                announcements.map((ann) => (
                  <div key={ann.id} className="space-y-1 px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-foreground">
                        {ann.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatMatchDateTime(ann.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {ann.body}
                    </p>
                  </div>
                ))
              ) : (
                <p className="px-5 py-6 text-xs text-muted-foreground">
                  {t.match.noAnnouncementsYet}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Organizer Modals */}
      {isOrganizerOrAdmin && editOpen && (
        <EditMatchModal
          key={match.id}
          open={editOpen}
          onOpenChange={setEditOpen}
          match={match}
        />
      )}

      {isOrganizerOrAdmin && resultOpen && (
        <UpdateMatchResultModal
          key={match.id}
          open={resultOpen}
          onOpenChange={setResultOpen}
          match={match}
        />
      )}

      {isOrganizerOrAdmin && (
        <Dialog open={announcementOpen} onOpenChange={setAnnouncementOpen}>
          <DialogContent className="border-border bg-white sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                {t.match.postAnnouncementTitle}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {t.match.postAnnouncementDesc}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handlePostAnnouncement} className="space-y-3">
              <Input
                required
                placeholder="Announcement title"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
              />
              <textarea
                rows={3}
                required
                placeholder="Details..."
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                className="w-full rounded-xl border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
              <Button type="submit" disabled={postingAnn} className="w-full gap-1.5">
                {postingAnn && <Loader2 className="size-3.5 animate-spin" />}
                {t.match.publishAnnouncement}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {isOrganizerOrAdmin && (
        <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogContent className="border-border bg-white sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                {t.match.uploadMatchMediaTitle}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {t.match.uploadMatchMediaDesc}
              </DialogDescription>
            </DialogHeader>
            <MediaUploader
              folder="matches/"
              accept="all"
              label="Match Photo / Video"
              onUploadComplete={(res) =>
                void handleMatchMediaUpload(
                  res.publicUrl,
                  res.mediaType,
                  res.filename
                )
              }
            />
          </DialogContent>
        </Dialog>
      )}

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
                className="max-h-[75vh] w-full rounded-xl bg-surface object-contain"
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
