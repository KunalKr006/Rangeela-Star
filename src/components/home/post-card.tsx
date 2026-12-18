"use client"

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import {
  Award,
  Heart,
  Loader2,
  MessageCircle,
  Send,
  Share2,
  Trophy,
} from "lucide-react"
import { toast } from "sonner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/components/auth/auth-provider"
import { useLanguage } from "@/components/i18n/language-provider"
import { createClient } from "@/lib/supabase/client"
import { formatShortDate, type HomePostComment, type HomePostItem } from "@/lib/home-types"
import { getDisplayInitials, getDisplayName } from "@/lib/user-display"
import { cn } from "cn"

export function PostCard({
  post,
  index = 0,
}: {
  post: HomePostItem
  index?: number
}) {
  const { user, profile, openAuthModal } = useAuth()
  const { t } = useLanguage()

  const [liked, setLiked] = useState(post.likedByMe)
  const [likeCount, setLikeCount] = useState(post.likeCount)
  const [likePending, setLikePending] = useState(false)

  const [commentsOpen, setCommentsOpen] = useState(false)
  const [comments, setComments] = useState<HomePostComment[]>(post.comments)
  const [commentText, setCommentText] = useState("")
  const [commentSubmitting, setCommentSubmitting] = useState(false)

  const authorInitials = getDisplayInitials(
    post.author.fullName,
    post.author.username
  )

  const handleToggleLike = async () => {
    if (likePending) return

    if (post.isSample) {
      const nextLiked = !liked
      setLiked(nextLiked)
      setLikeCount((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)))
      return
    }

    if (!user) {
      toast.info(t.home.signInToLike)
      openAuthModal("login", "/")
      return
    }

    const supabase = createClient()
    if (!supabase) return

    const nextLiked = !liked
    setLiked(nextLiked)
    setLikeCount((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)))
    setLikePending(true)

    const { error } = nextLiked
      ? await supabase.from("post_likes").insert({
          post_id: post.id,
          user_id: user.id,
        })
      : await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", post.id)
          .eq("user_id", user.id)

    setLikePending(false)

    if (error) {
      setLiked(!nextLiked)
      setLikeCount((prev) => Math.max(0, prev + (nextLiked ? -1 : 1)))
      toast.error("Could not update like", { description: error.message })
    }
  }

  const handleAddComment = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = commentText.trim()
    if (!trimmed) return

    if (post.isSample) {
      if (!user) {
        toast.info(t.home.signInToComment)
        openAuthModal("login", "/")
        return
      }
      setComments((prev) => [
        ...prev,
        {
          id: `local-${Date.now()}`,
          postId: post.id,
          content: trimmed,
          createdAt: new Date().toISOString(),
          author: {
            id: user.id,
            fullName: getDisplayName(profile?.full_name, user.email, "Athlete"),
            username: profile?.username ?? null,
            avatarUrl: profile?.avatar_url ?? null,
            role: profile?.role ?? "user",
          },
        },
      ])
      setCommentText("")
      return
    }

    if (!user) {
      toast.info(t.home.signInToComment)
      openAuthModal("login", "/")
      return
    }

    const supabase = createClient()
    if (!supabase) return

    setCommentSubmitting(true)
    const { data, error } = await supabase
      .from("post_comments")
      .insert({
        post_id: post.id,
        user_id: user.id,
        content: trimmed,
      })
      .select("*")
      .single()

    setCommentSubmitting(false)

    if (error || !data) {
      toast.error("Comment failed", {
        description: error?.message || "Please try again.",
      })
      return
    }

    setComments((prev) => [
      ...prev,
      {
        id: data.id,
        postId: data.post_id,
        content: data.content,
        createdAt: data.created_at,
        author: {
          id: user.id,
          fullName: getDisplayName(profile?.full_name, user.email, "Athlete"),
          username: profile?.username ?? null,
          avatarUrl: profile?.avatar_url ?? null,
          role: profile?.role ?? "user",
        },
      },
    ])
    setCommentText("")
  }

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/#post-${post.id}`
        : `/#post-${post.id}`

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${post.author.fullName} on Rangeela Star`,
          text: post.content.slice(0, 100),
          url: shareUrl,
        })
        return
      } catch {
        // User cancelled or share sheet unavailable; fall back to clipboard.
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl)
      toast.success(t.home.linkCopied)
    }
  }

  return (
    <motion.article
      id={`post-${post.id}`}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.05, 0.25) }}
    >
      <Card className="overflow-hidden border-border bg-white shadow-xs transition-colors hover:border-primary/60">
        <CardHeader className="flex flex-row items-start justify-between gap-3 px-4 pt-4 pb-2 sm:px-5">
          <div className="flex items-center gap-3">
            <Avatar className="size-10 ring-2 ring-primary/60">
              {post.author.avatarUrl && (
                <AvatarImage
                  src={post.author.avatarUrl}
                  alt={post.author.fullName}
                />
              )}
              <AvatarFallback className="bg-highlight text-xs font-bold text-foreground">
                {authorInitials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {post.author.username ? (
                  <Link
                    href={`/profile/${post.author.username}`}
                    className="truncate text-sm font-bold text-foreground hover:underline hover:decoration-primary hover:decoration-2"
                  >
                    {post.author.fullName}
                  </Link>
                ) : (
                  <p className="truncate text-sm font-bold text-foreground">
                    {post.author.fullName}
                  </p>
                )}
                {post.author.role !== "user" && (
                  <Badge variant="award" className="px-1.5 text-[10px] capitalize">
                    {t.roles[post.author.role]}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {post.author.username ? `@${post.author.username} · ` : ""}
                {formatShortDate(post.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            {post.isFeatured && (
              <Badge variant="award" className="gap-1 text-[10px]">
                <Award className="size-2.5" />
                {t.common.featured}
              </Badge>
            )}
            {post.tournamentName && (
              <Badge variant="highlight" className="max-w-44 truncate gap-1 text-[10px]">
                <Trophy className="size-2.5 shrink-0 text-primary-hover" />
                <span className="truncate">{post.tournamentName}</span>
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-3 px-4 py-2 sm:px-5">
          <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
            {post.content}
          </p>

          {post.mediaUrl && post.mediaType === "photo" && (
            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.mediaUrl}
                alt="Community post media"
                className="max-h-96 w-full object-cover"
              />
            </div>
          )}

          {post.mediaUrl && post.mediaType === "video" && (
            <div className="overflow-hidden rounded-2xl border border-border bg-black">
              <video
                src={post.mediaUrl}
                controls
                playsInline
                preload="metadata"
                className="max-h-96 w-full object-contain"
              />
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col items-stretch gap-3 border-t border-border bg-surface/60 px-4 py-2.5 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <motion.div whileTap={{ scale: 0.9 }}>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleToggleLike}
                  disabled={likePending}
                  className={cn(
                    "h-8 gap-1.5 rounded-full px-3 text-xs font-semibold",
                    liked
                      ? "bg-status-live-bg text-status-live hover:bg-status-live-bg"
                      : "text-muted-foreground hover:bg-highlight hover:text-foreground"
                  )}
                >
                  <Heart
                    className={cn("size-4", liked && "fill-status-live text-status-live")}
                  />
                  <span>{likeCount}</span>
                </Button>
              </motion.div>

              <motion.div whileTap={{ scale: 0.94 }}>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setCommentsOpen((prev) => !prev)}
                  className={cn(
                    "h-8 gap-1.5 rounded-full px-3 text-xs font-semibold",
                    commentsOpen
                      ? "bg-highlight text-foreground"
                      : "text-muted-foreground hover:bg-highlight hover:text-foreground"
                  )}
                >
                  <MessageCircle className="size-4" />
                  <span>{comments.length}</span>
                </Button>
              </motion.div>
            </div>

            <motion.div whileTap={{ scale: 0.94 }}>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleShare}
                className="h-8 gap-1.5 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-highlight hover:text-foreground"
              >
                <Share2 className="size-3.5" />
                {t.common.share}
              </Button>
            </motion.div>
          </div>

          <AnimatePresence initial={false}>
            {commentsOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden border-t border-border pt-3"
              >
                <div className="space-y-3">
                  {comments.length > 0 ? (
                    <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
                      {comments.map((comment) => (
                        <div
                          key={comment.id}
                          className="flex items-start gap-2.5 rounded-xl border border-border bg-white p-2.5"
                        >
                          <Avatar size="sm" className="mt-0.5 size-6">
                            {comment.author.avatarUrl && (
                              <AvatarImage
                                src={comment.author.avatarUrl}
                                alt={comment.author.fullName}
                              />
                            )}
                            <AvatarFallback className="bg-highlight text-[10px] font-bold text-foreground">
                              {getDisplayInitials(
                                comment.author.fullName,
                                comment.author.username
                              )}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-xs font-bold text-foreground">
                                {comment.author.fullName}
                              </p>
                              <span className="shrink-0 text-[10px] text-muted-foreground">
                                {formatShortDate(comment.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {comment.content}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {t.home.noComments}
                    </p>
                  )}

                  <form
                    onSubmit={handleAddComment}
                    className="flex items-center gap-2"
                  >
                    <Input
                      value={commentText}
                      onChange={(event) => setCommentText(event.target.value)}
                      placeholder={
                        user
                          ? t.home.writeComment
                          : t.home.signInToComment
                      }
                      aria-label={t.home.writeComment}
                      className="h-9 flex-1 bg-white text-xs"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={commentSubmitting}
                      className="h-9 gap-1 px-3"
                    >
                      {commentSubmitting ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Send className="size-3.5" />
                      )}
                      <span className="sr-only sm:not-sr-only">{t.common.post}</span>
                    </Button>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardFooter>
      </Card>
    </motion.article>
  )
}
