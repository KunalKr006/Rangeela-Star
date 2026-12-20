"use client"

import { motion } from "framer-motion"
import { Award, Share2, Trophy } from "lucide-react"
import { toast } from "sonner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { useLanguage } from "@/components/i18n/language-provider"
import { formatShortDate, type HomePostItem } from "@/lib/home-types"
import { getDisplayInitials } from "@/lib/user-display"

export function PostCard({
  post,
  index = 0,
}: {
  post: HomePostItem
  index?: number
}) {
  const { t } = useLanguage()

  const authorInitials = getDisplayInitials(
    post.author.fullName,
    post.author.username
  )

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
                <p className="truncate text-sm font-bold text-foreground">
                  {post.author.fullName}
                </p>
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
                alt="Rangeela Star post media"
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

        <CardFooter className="flex items-center justify-end border-t border-border bg-surface/60 px-4 py-2.5 sm:px-5">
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
        </CardFooter>
      </Card>
    </motion.article>
  )
}
