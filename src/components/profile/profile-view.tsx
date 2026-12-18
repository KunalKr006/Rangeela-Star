"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import {
  Camera,
  CheckCircle2,
  Edit3,
  Film,
  Heart,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquareText,
  Shield,
} from "lucide-react"
import { toast } from "sonner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ErrorBanner } from "@/components/shared/error-banner"
import { MediaUploader } from "@/components/shared/media-uploader"
import { PostCard } from "@/components/home/post-card"
import { useAuth } from "@/components/auth/auth-provider"
import { useLanguage } from "@/components/i18n/language-provider"
import { createClient } from "@/lib/supabase/client"
import { formatShortDate, type HomePostItem } from "@/lib/home-types"
import type { ProfilePagePayload } from "@/lib/profile-types"
import { getDisplayInitials, getDisplayName } from "@/lib/user-display"

const PROFILE_TABS = [
  "posts",
  "photos",
  "videos",
  "likes",
  "activity",
] as const

export function ProfileView({ data }: { data: ProfilePagePayload }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { refreshSession, openLogoutDialog } = useAuth()
  const { t } = useLanguage()

  const initialTabParam = (searchParams.get("tab") ?? "posts").toLowerCase()
  const initialTab = PROFILE_TABS.includes(
    initialTabParam as (typeof PROFILE_TABS)[number]
  )
    ? initialTabParam
    : "posts"

  const routeError = searchParams.get("error")

  const [activeTab, setActiveTab] = useState(initialTab)
  const [profileState, setProfileState] = useState(data.profile)
  const [editOpen, setEditOpen] = useState(false)
  const [quickMediaTarget, setQuickMediaTarget] = useState<
    "avatar" | "cover" | null
  >(null)
  const [lightboxPost, setLightboxPost] = useState<HomePostItem | null>(null)

  // Edit Profile form state
  const [fullName, setFullName] = useState(data.profile.full_name ?? "")
  const [username, setUsername] = useState(data.profile.username ?? "")
  const [location, setLocation] = useState(data.profile.location ?? "")
  const [bio, setBio] = useState(data.profile.bio ?? "")
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    data.profile.avatar_url
  )
  const [coverUrl, setCoverUrl] = useState<string | null>(
    data.profile.cover_url
  )
  const [savingProfile, setSavingProfile] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Change Password form state
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [updatingPassword, setUpdatingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  const displayName = getDisplayName(
    profileState.full_name,
    data.userEmail ?? profileState.username,
    "Rangeela Athlete"
  )
  const initials = getDisplayInitials(
    displayName,
    data.userEmail ?? profileState.username
  )

  const persistProfilePatch = async (patch: {
    full_name?: string | null
    username?: string | null
    location?: string | null
    bio?: string | null
    avatar_url?: string | null
    cover_url?: string | null
  }) => {
    const supabase = createClient()
    if (!supabase) {
      throw new Error("Supabase is not configured.")
    }

    const { data: updated, error } = await supabase
      .from("profiles")
      .update(patch)
      .eq("id", profileState.id)
      .select("*")
      .single()

    if (error || !updated) {
      throw new Error(error?.message || "Could not update profile.")
    }

    setProfileState(updated)
    await refreshSession()
    router.refresh()
    return updated
  }

  const handleSaveProfileModal = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaveError(null)

    const cleanUsername = username
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")

    if (username.trim() && cleanUsername.length < 3) {
      setSaveError(
        "Username must contain at least 3 alphanumeric or underscore characters."
      )
      return
    }

    setSavingProfile(true)
    try {
      await persistProfilePatch({
        full_name: fullName.trim() || null,
        username: cleanUsername || null,
        location: location.trim() || null,
        bio: bio.trim() || null,
        avatar_url: avatarUrl,
        cover_url: coverUrl,
      })
      toast.success("Profile updated!")
      setEditOpen(false)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save profile."
      setSaveError(message)
      toast.error("Update failed", { description: message })
    } finally {
      setSavingProfile(false)
    }
  }

  const handleQuickMediaUploaded = async (publicUrl: string) => {
    const target = quickMediaTarget
    if (!target) return

    try {
      if (target === "avatar") {
        setAvatarUrl(publicUrl)
        await persistProfilePatch({ avatar_url: publicUrl })
        toast.success("Profile picture updated!")
      } else {
        setCoverUrl(publicUrl)
        await persistProfilePatch({ cover_url: publicUrl })
        toast.success("Cover image updated!")
      }
      setQuickMediaTarget(null)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save uploaded image."
      toast.error("Could not update profile image", { description: message })
    }
  }

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault()
    setPasswordError(null)

    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters long.")
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.")
      return
    }

    const supabase = createClient()
    if (!supabase) {
      setPasswordError("Supabase Auth is not configured.")
      return
    }

    setUpdatingPassword(true)
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    })
    setUpdatingPassword(false)

    if (error) {
      setPasswordError(error.message)
      toast.error("Password update failed", { description: error.message })
      return
    }

    setNewPassword("")
    setConfirmPassword("")
    toast.success("Password updated successfully!")
  }

  return (
    <div className="space-y-6">
      {routeError === "admin_required" && (
        <ErrorBanner
          variant="warning"
          title={t.profile.adminRequiredTitle}
          message={t.profile.adminRequiredDesc}
        />
      )}

      {/* Cover Image & Profile Header Card */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border bg-white py-0 shadow-xs">
          {/* Cover Image */}
          <div className="relative h-44 w-full overflow-hidden border-b border-border bg-foreground sm:h-56">
            {profileState.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profileState.cover_url}
                alt={`${displayName} cover`}
                className="size-full object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="size-full bg-cover bg-center opacity-90"
                style={{ backgroundImage: "url('/images/hero-arena.svg')" }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />

            {data.isOwnProfile && (
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => setQuickMediaTarget("cover")}
                className="absolute top-3 right-3 gap-1.5 border-white/40 bg-white/90 text-foreground backdrop-blur-xs hover:bg-primary"
              >
                <Camera className="size-3.5" />
                {t.profile.changeCover}
              </Button>
            )}
          </div>

          <CardContent className="relative px-5 pt-0 pb-6 sm:px-6">
            <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
                <div className="relative w-fit">
                  <Avatar className="size-24 ring-4 ring-white shadow-md sm:size-28">
                    {profileState.avatar_url && (
                      <AvatarImage
                        src={profileState.avatar_url}
                        alt={displayName}
                      />
                    )}
                    <AvatarFallback className="bg-primary text-2xl font-extrabold text-primary-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  {data.isOwnProfile && (
                    <button
                      type="button"
                      onClick={() => setQuickMediaTarget("avatar")}
                      aria-label="Update profile picture"
                      className="absolute right-0 bottom-0 flex size-8 items-center justify-center rounded-full border-2 border-white bg-primary text-primary-foreground shadow-sm transition-transform hover:scale-105 hover:bg-primary-hover"
                    >
                      <Camera className="size-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-1 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-extrabold text-foreground sm:text-2xl">
                      {displayName}
                    </h1>
                    <Badge variant="open" className="gap-1">
                      <CheckCircle2 className="size-3" />
                      {t.common.verified}
                    </Badge>
                    <Badge variant="award" className="capitalize">
                      {t.roles[profileState.role]}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {profileState.username
                      ? `@${profileState.username}`
                      : data.userEmail ?? "Rangeela Member"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {data.isOwnProfile && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setFullName(profileState.full_name ?? "")
                        setUsername(profileState.username ?? "")
                        setLocation(profileState.location ?? "")
                        setBio(profileState.bio ?? "")
                        setAvatarUrl(profileState.avatar_url)
                        setCoverUrl(profileState.cover_url)
                        setSaveError(null)
                        setEditOpen(true)
                      }}
                      className="gap-1.5"
                    >
                      <Edit3 className="size-3.5" />
                      {t.profile.editProfile}
                    </Button>
                    {profileState.role === "admin" && (
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="gap-1.5 bg-white"
                      >
                        <Link href="/admin">
                          <Shield className="size-3.5 text-status-award" />
                          {t.nav.adminPortal}
                        </Link>
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {profileState.bio && (
                <p className="max-w-2xl text-sm leading-relaxed text-foreground">
                  {profileState.bio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-primary-hover" />
                  {profileState.location || t.profile.locationNotSet}
                </span>
                {profileState.username && (
                  <Link
                    href={`/profile/${profileState.username}`}
                    className="font-semibold text-foreground hover:underline hover:decoration-primary hover:decoration-2"
                  >
                    {t.profile.publicLink}: /profile/{profileState.username}
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-4">
                <div className="rounded-xl border border-border bg-surface px-3 py-2 text-center">
                  <p className="text-lg font-extrabold text-foreground">
                    {data.posts.length}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{t.profile.statPosts}</p>
                </div>
                <div className="rounded-xl border border-border bg-surface px-3 py-2 text-center">
                  <p className="text-lg font-extrabold text-foreground">
                    {data.photos.length}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{t.profile.statPhotos}</p>
                </div>
                <div className="rounded-xl border border-border bg-surface px-3 py-2 text-center">
                  <p className="text-lg font-extrabold text-foreground">
                    {data.videos.length}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{t.profile.statVideos}</p>
                </div>
                <div className="rounded-xl border border-primary/40 bg-highlight/60 px-3 py-2 text-center">
                  <p className="text-lg font-extrabold text-foreground">
                    {data.likedPosts.length}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{t.profile.statLiked}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Activity & Media Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-surface p-1 ring-1 ring-border">
          <TabsTrigger
            value="posts"
            className="gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            <MessageSquareText className="size-3.5" />
            {t.profile.tabPosts} ({data.posts.length})
          </TabsTrigger>
          <TabsTrigger
            value="photos"
            className="gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            <ImageIcon className="size-3.5" />
            {t.profile.tabPhotos} ({data.photos.length})
          </TabsTrigger>
          <TabsTrigger
            value="videos"
            className="gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            <Film className="size-3.5" />
            {t.profile.tabVideos} ({data.videos.length})
          </TabsTrigger>
          <TabsTrigger
            value="likes"
            className="gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            <Heart className="size-3.5" />
            {t.profile.tabLikes} ({data.likedPosts.length})
          </TabsTrigger>
          <TabsTrigger
            value="activity"
            className="gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
          >
            <MessageCircle className="size-3.5" />
            {t.profile.tabActivity} ({data.commentActivity.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="posts" className="space-y-4">
          {data.posts.length > 0 ? (
            data.posts.map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <p className="text-sm font-bold text-foreground">{t.profile.noPostsYet}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t.profile.noPostsHint}
              </p>
              <Button asChild size="sm" className="mt-3">
                <Link href="/#community-feed">{t.profile.goToFeed}</Link>
              </Button>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="photos">
          {data.photos.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.photos.map((photoPost) => (
                <Card
                  key={photoPost.id}
                  className="overflow-hidden border-border bg-white py-0 shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxPost(photoPost)}
                    className="block aspect-video w-full cursor-zoom-in overflow-hidden bg-surface"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoPost.mediaUrl!}
                      alt={photoPost.content}
                      className="size-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </button>
                  <CardContent className="space-y-1 p-3.5">
                    <p className="line-clamp-2 text-xs font-medium text-foreground">
                      {photoPost.content}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatShortDate(photoPost.createdAt)}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <p className="text-sm font-bold text-foreground">
                {t.profile.noPhotosYet}
              </p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="videos">
          {data.videos.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {data.videos.map((videoPost) => (
                <Card
                  key={videoPost.id}
                  className="overflow-hidden border-border bg-white py-0 shadow-xs"
                >
                  <div className="aspect-video bg-black">
                    <video
                      src={videoPost.mediaUrl!}
                      controls
                      playsInline
                      preload="metadata"
                      className="size-full object-contain"
                    />
                  </div>
                  <CardContent className="space-y-1 p-3.5">
                    <p className="line-clamp-2 text-xs font-medium text-foreground">
                      {videoPost.content}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatShortDate(videoPost.createdAt)}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <p className="text-sm font-bold text-foreground">
                {t.profile.noVideosYet}
              </p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="likes" className="space-y-4">
          {data.likedPosts.length > 0 ? (
            data.likedPosts.map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <p className="text-sm font-bold text-foreground">
                {t.profile.noLikesYet}
              </p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="activity">
          {data.commentActivity.length > 0 ? (
            <Card className="divide-y divide-border overflow-hidden border-border bg-white py-0 shadow-xs">
              {data.commentActivity.map((item) => (
                <div key={item.id} className="space-y-1.5 p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {t.profile.commentedOn}{" "}
                      <strong className="text-foreground">
                        {item.postAuthorName}
                      </strong>
                    </span>
                    <span>{formatShortDate(item.createdAt)}</span>
                  </div>
                  <p className="rounded-xl bg-highlight/60 px-3 py-2 text-sm font-medium text-foreground">
                    &ldquo;{item.content}&rdquo;
                  </p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">
                    Post: {item.postExcerpt}
                  </p>
                </div>
              ))}
            </Card>
          ) : (
            <Card className="border-dashed border-border bg-surface p-8 text-center">
              <p className="text-sm font-bold text-foreground">
                {t.profile.noActivityYet}
              </p>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Account Settings Section (Owner Only) */}
      {data.isOwnProfile && (
        <section aria-label="Account Settings" className="pt-4">
          <Card className="overflow-hidden border-border bg-white py-0 shadow-xs">
            <CardHeader className="border-b border-border bg-surface px-5 py-4">
              <CardTitle className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <KeyRound className="size-4 text-primary-hover" />
                {t.profile.accountSettings}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
              <form
                onSubmit={handleChangePassword}
                className="space-y-3.5 lg:col-span-7"
              >
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-foreground">
                    {t.profile.changePassword}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {t.profile.changePasswordHint}
                  </p>
                </div>

                {passwordError && (
                  <ErrorBanner
                    variant="error"
                    title="Password update failed"
                    message={passwordError}
                    onDismiss={() => setPasswordError(null)}
                  />
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="new-password"
                      className="text-xs font-semibold text-foreground"
                    >
                      {t.profile.newPassword}
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="new-password"
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="h-9 bg-white pl-8"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="confirm-password"
                      className="text-xs font-semibold text-foreground"
                    >
                      {t.profile.confirmPassword}
                    </label>
                    <Input
                      id="confirm-password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="h-9 bg-white"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  size="sm"
                  disabled={updatingPassword}
                  className="gap-1.5"
                >
                  {updatingPassword && (
                    <Loader2 className="size-3.5 animate-spin" />
                  )}
                  {t.profile.updatePassword}
                </Button>
              </form>

              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-status-live/25 bg-status-live-bg/40 p-4 lg:col-span-5">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-foreground">
                    {t.profile.sessionSignOut}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t.profile.signedInAs}{" "}
                    <span className="font-semibold text-foreground">
                      {data.userEmail || displayName}
                    </span>
                    . {t.profile.signOutHint}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={openLogoutDialog}
                  className="w-fit gap-1.5 bg-status-live text-white hover:bg-status-live/90"
                >
                  <LogOut className="size-3.5" />
                  {t.nav.signOut}
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Edit Profile Modal */}
      {data.isOwnProfile && (
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-white p-0 sm:max-w-xl">
            <DialogHeader className="border-b border-border bg-gradient-to-r from-highlight/80 via-white to-surface px-5 pt-5 pb-4">
              <DialogTitle className="text-lg font-extrabold text-foreground">
                {t.profile.editModalTitle}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {t.profile.editModalDesc}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSaveProfileModal} className="space-y-4 p-5">
              {saveError && (
                <ErrorBanner
                  variant="error"
                  title="Update failed"
                  message={saveError}
                  onDismiss={() => setSaveError(null)}
                />
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    {t.auth.fullNameLabel}
                  </label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    {t.auth.usernameLabel}
                  </label>
                  <Input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="your_username"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.profile.locationLabel}
                </label>
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Tirilbasa, Chaibasa"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {t.profile.bioLabel}
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="All-rounder · Weekend turf league captain"
                  className="w-full rounded-xl border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MediaUploader
                  folder="profiles/"
                  accept="image"
                  label={t.profile.avatarLabel}
                  value={avatarUrl}
                  maxImageSizeMB={5}
                  onUploadComplete={(res) => setAvatarUrl(res.publicUrl)}
                  onRemove={() => setAvatarUrl(null)}
                />
                <MediaUploader
                  folder="profiles/"
                  accept="image"
                  label={t.profile.coverLabel}
                  value={coverUrl}
                  maxImageSizeMB={10}
                  onUploadComplete={(res) => setCoverUrl(res.publicUrl)}
                  onRemove={() => setCoverUrl(null)}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditOpen(false)}
                >
                  {t.common.cancel}
                </Button>
                <Button
                  type="submit"
                  disabled={savingProfile}
                  className="gap-1.5"
                >
                  {savingProfile && (
                    <Loader2 className="size-3.5 animate-spin" />
                  )}
                  {t.profile.saveProfile}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Quick Cover/Avatar R2 Upload Modal */}
      {data.isOwnProfile && (
        <Dialog
          open={Boolean(quickMediaTarget)}
          onOpenChange={(open) => !open && setQuickMediaTarget(null)}
        >
          <DialogContent className="border-border bg-white sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">
                {quickMediaTarget === "avatar"
                  ? t.profile.updatePictureTitle
                  : t.profile.updateCoverTitle}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Uploads directly to Cloudflare R2 under profiles/.
              </DialogDescription>
            </DialogHeader>
            <MediaUploader
              folder="profiles/"
              accept="image"
              label={
                quickMediaTarget === "avatar" ? "Profile Avatar" : "Cover Banner"
              }
              value={
                quickMediaTarget === "avatar"
                  ? profileState.avatar_url
                  : profileState.cover_url
              }
              onUploadComplete={(res) =>
                void handleQuickMediaUploaded(res.publicUrl)
              }
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Photo Lightbox */}
      <Dialog
        open={Boolean(lightboxPost)}
        onOpenChange={(open) => !open && setLightboxPost(null)}
      >
        <DialogContent className="border-border bg-white p-3 sm:max-w-2xl">
          {lightboxPost && (
            <div className="space-y-2">
              <DialogTitle className="text-sm font-bold">
                {displayName}
              </DialogTitle>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxPost.mediaUrl!}
                alt={lightboxPost.content}
                className="max-h-[75vh] w-full rounded-xl bg-surface object-contain"
              />
              <p className="text-xs text-muted-foreground">
                {lightboxPost.content}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
