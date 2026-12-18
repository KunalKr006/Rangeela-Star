"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Film, Image as ImageIcon, Loader2, MessageSquareText, Sparkles } from "lucide-react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ErrorBanner } from "@/components/shared/error-banner"
import { MediaUploader } from "@/components/shared/media-uploader"
import { useAuth } from "@/components/auth/auth-provider"
import { useLanguage } from "@/components/i18n/language-provider"
import { createClient } from "@/lib/supabase/client"
import { getDisplayName } from "@/lib/user-display"
import type { HomePostItem, HomeTournamentCardItem } from "@/lib/home-types"
import type { MediaType } from "@/types/database"

interface CreatePostModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tournaments: HomeTournamentCardItem[]
  onPostCreated: (post: HomePostItem) => void
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function CreatePostModal({
  open,
  onOpenChange,
  tournaments,
  onPostCreated,
}: CreatePostModalProps) {
  const router = useRouter()
  const { user, profile } = useAuth()
  const { t } = useLanguage()

  const [mediaType, setMediaType] = useState<MediaType>("text")
  const [content, setContent] = useState("")
  const [mediaUrl, setMediaUrl] = useState<string | null>(null)
  const [tournamentId, setTournamentId] = useState<string>("")
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const selectableTournaments = tournaments.filter((t) => UUID_REGEX.test(t.id))

  const resetForm = () => {
    setMediaType("text")
    setContent("")
    setMediaUrl(null)
    setTournamentId("")
    setErrorMessage(null)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  const handleTabChange = (nextType: string) => {
    const typed = nextType as MediaType
    setMediaType(typed)
    if (typed === "text") {
      setMediaUrl(null)
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)

    if (!user) {
      setErrorMessage("Please sign in to publish a post.")
      return
    }

    const trimmedContent = content.trim()
    if (!trimmedContent) {
      setErrorMessage("Write a short caption or matchday update before posting.")
      return
    }

    if ((mediaType === "photo" || mediaType === "video") && !mediaUrl) {
      setErrorMessage(
        `Upload a ${mediaType} first or switch back to the Text tab.`
      )
      return
    }

    const supabase = createClient()
    if (!supabase) {
      setErrorMessage("Supabase is not configured.")
      return
    }

    setSubmitting(true)
    const selectedTournamentId =
      tournamentId && UUID_REGEX.test(tournamentId) ? tournamentId : null

    const { data, error } = await supabase
      .from("posts")
      .insert({
        user_id: user.id,
        tournament_id: selectedTournamentId,
        content: trimmedContent,
        media_url: mediaType === "text" ? null : mediaUrl,
        media_type: mediaType,
      })
      .select("*")
      .single()

    setSubmitting(false)

    if (error || !data) {
      const msg = error?.message || "Could not publish post."
      setErrorMessage(msg)
      toast.error("Post failed", { description: msg })
      return
    }

    const taggedTournament = selectableTournaments.find(
      (t) => t.id === selectedTournamentId
    )

    onPostCreated({
      id: data.id,
      content: data.content,
      mediaUrl: data.media_url,
      mediaType: data.media_type,
      isFeatured: data.is_featured,
      createdAt: data.created_at,
      tournamentId: data.tournament_id,
      tournamentName: taggedTournament?.name ?? null,
      author: {
        id: user.id,
        fullName: getDisplayName(profile?.full_name, user.email, "Athlete"),
        username: profile?.username ?? null,
        avatarUrl: profile?.avatar_url ?? null,
        role: profile?.role ?? "user",
      },
      likeCount: 0,
      likedByMe: false,
      comments: [],
      isSample: false,
    })

    toast.success("Post published to the community feed!")
    handleOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-white p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border bg-gradient-to-r from-highlight/80 via-white to-surface px-5 pt-5 pb-4">
          <DialogTitle className="flex items-center gap-2 text-lg font-extrabold text-foreground">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            {t.home.createPostModalTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.home.createPostModalDesc}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {errorMessage && (
            <ErrorBanner
              variant="error"
              title="Cannot publish post"
              message={errorMessage}
              onDismiss={() => setErrorMessage(null)}
            />
          )}

          <Tabs value={mediaType} onValueChange={handleTabChange} className="space-y-3">
            <TabsList className="grid w-full grid-cols-3 bg-surface p-1 ring-1 ring-border">
              <TabsTrigger
                value="text"
                className="gap-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
              >
                <MessageSquareText className="size-3.5" />
                {t.home.tabText}
              </TabsTrigger>
              <TabsTrigger
                value="photo"
                className="gap-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
              >
                <ImageIcon className="size-3.5" />
                {t.home.tabPhoto}
              </TabsTrigger>
              <TabsTrigger
                value="video"
                className="gap-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
              >
                <Film className="size-3.5" />
                {t.home.tabVideo}
              </TabsTrigger>
            </TabsList>

            <div className="space-y-1.5">
              <label
                htmlFor="post-content"
                className="text-xs font-semibold text-foreground"
              >
                {t.home.captionLabel}
              </label>
              <textarea
                id="post-content"
                rows={4}
                required
                placeholder={t.home.captionPlaceholder}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                className="w-full rounded-xl border border-input bg-white px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>

            <TabsContent value="photo" className="mt-0">
              <MediaUploader
                folder="posts/"
                accept="image"
                label={t.home.attachPhoto}
                value={mediaType === "photo" ? mediaUrl : null}
                onUploadComplete={(result) => setMediaUrl(result.publicUrl)}
                onRemove={() => setMediaUrl(null)}
              />
            </TabsContent>

            <TabsContent value="video" className="mt-0">
              <MediaUploader
                folder="posts/"
                accept="video"
                label={t.home.attachVideo}
                value={mediaType === "video" ? mediaUrl : null}
                onUploadComplete={(result) => setMediaUrl(result.publicUrl)}
                onRemove={() => setMediaUrl(null)}
              />
            </TabsContent>
          </Tabs>

          {selectableTournaments.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor="post-tournament"
                className="text-xs font-semibold text-foreground"
              >
                {t.home.tagTournament}
              </label>
              <select
                id="post-tournament"
                value={tournamentId}
                onChange={(event) => setTournamentId(event.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">{t.home.noTournamentTag}</option>
                {selectableTournaments.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={submitting} className="gap-1.5">
              {submitting && <Loader2 className="size-3.5 animate-spin" />}
              {submitting ? t.home.publishing : t.home.publishPost}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
