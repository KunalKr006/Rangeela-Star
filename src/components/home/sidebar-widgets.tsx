"use client"

import { useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  Radio,
  Sparkles,
  Trophy,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useRealtimeMatches } from "@/hooks/use-realtime-matches"
import { useLanguage } from "@/components/i18n/language-provider"
import {
  formatShortDate,
  type HomeAnnouncementItem,
  type HomeMatchResultItem,
  type HomePostItem,
} from "@/lib/home-types"
import { getDisplayInitials } from "@/lib/user-display"

export function RecentMatchResultsWidget({
  matches: initialMatches,
}: {
  matches: HomeMatchResultItem[]
}) {
  const [matches, setMatches] = useState(initialMatches)
  const { t } = useLanguage()

  useRealtimeMatches({
    onMatchChange: (eventType, updated) => {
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
              }
            : m
        )
      )
    },
  })

  if (matches.length === 0) {
    return null
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-surface px-4 py-3">
        <CardTitle className="flex items-center gap-2 text-sm font-extrabold text-foreground">
          <Trophy className="size-4 text-primary-hover" />
          {t.home.recentMatchesTitle}
        </CardTitle>
        <Badge variant="open" className="text-[10px]">
          {t.home.scoreboard}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3 p-4">
        {matches.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-surface p-4 text-center text-xs text-muted-foreground">
            {t.tournaments.noMatchResults}
          </p>
        ) : (
          matches.map((match) => (
          <motion.div key={match.id} whileTap={{ scale: 0.98 }}>
            <Link
              href={`/matches/${match.id}`}
              className="group block rounded-xl border border-border bg-surface/60 p-3 transition-colors hover:border-primary-hover hover:bg-highlight/40"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-semibold text-muted-foreground">
                  {match.stage} · {match.tournamentName}
                </span>
                {match.status === "live" ? (
                  <Badge variant="live" className="gap-1 px-1.5 text-[10px]">
                    <Radio className="size-2.5 animate-pulse" />
                    {t.status.live}
                  </Badge>
                ) : (
                  <Badge variant="open" className="px-1.5 text-[10px]">
                    {t.status.final}
                  </Badge>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 text-sm font-bold text-foreground">
                <span className="truncate">{match.teamAName}</span>
                <span className="shrink-0 rounded-lg bg-primary px-2 py-0.5 font-mono text-xs font-extrabold text-primary-foreground">
                  {match.scoreA} - {match.scoreB}
                </span>
                <span className="truncate text-right">{match.teamBName}</span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                {match.motmPlayer ? (
                  <span className="inline-flex items-center gap-1 truncate font-medium text-status-award-foreground">
                    <Award className="size-3 shrink-0 text-status-award" />
                    <span className="truncate">MOTM: {match.motmPlayer}</span>
                  </span>
                ) : (
                  <span className="truncate">{match.venue}</span>
                )}
                <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-foreground group-hover:underline">
                  {t.home.details}
                  <ArrowRight className="size-3" />
                </span>
              </div>
            </Link>
          </motion.div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

export function LatestAnnouncementsWidget({
  announcements,
}: {
  announcements: HomeAnnouncementItem[]
}) {
  const { t } = useLanguage()

  if (announcements.length === 0) {
    return null
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-surface px-4 py-3">
        <CardTitle className="flex items-center gap-2 text-sm font-extrabold text-foreground">
          <Megaphone className="size-4 text-primary-hover" />
          {t.home.announcementsTitle}
        </CardTitle>
        <Badge variant="highlight" className="text-[10px]">
          {t.home.official}
        </Badge>
      </CardHeader>
      <CardContent className="divide-y divide-border p-0">
        {announcements.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-muted-foreground">
            {t.match.noAnnouncementsYet}
          </p>
        ) : (
          announcements.map((item) => (
            <div key={item.id} className="space-y-1 px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-foreground">{item.title}</h3>
                <span className="shrink-0 text-[10px] text-muted-foreground">
                  {formatShortDate(item.createdAt)}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  )
}

export function FeaturedPostsWidget({ posts }: { posts: HomePostItem[] }) {
  const { t } = useLanguage()
  const [activeIndex, setActiveIndex] = useState(0)
  const safeIndex = posts.length > 0 ? activeIndex % posts.length : 0
  const activePost = posts[safeIndex]

  if (!activePost) {
    return null
  }

  return (
    <Card className="overflow-hidden border-primary/40 bg-gradient-to-b from-highlight/60 to-white shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/80 px-4 py-3">
        <CardTitle className="flex items-center gap-2 text-sm font-extrabold text-foreground">
          <Sparkles className="size-4 text-status-award" />
          {t.home.featuredPostsTitle}
        </CardTitle>

        {posts.length > 1 && (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              aria-label="Previous featured post"
              onClick={() =>
                setActiveIndex((prev) => (prev - 1 + posts.length) % posts.length)
              }
              className="bg-white"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              aria-label="Next featured post"
              onClick={() => setActiveIndex((prev) => (prev + 1) % posts.length)}
              className="bg-white"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={activePost.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2.5">
              <Avatar size="sm" className="size-8 ring-2 ring-primary">
                {activePost.author.avatarUrl && (
                  <AvatarImage
                    src={activePost.author.avatarUrl}
                    alt={activePost.author.fullName}
                  />
                )}
                <AvatarFallback className="bg-primary text-[11px] font-bold text-primary-foreground">
                  {getDisplayInitials(
                    activePost.author.fullName,
                    activePost.author.username
                  )}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-foreground">
                  {activePost.author.fullName}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {formatShortDate(activePost.createdAt)}
                </p>
              </div>
            </div>

            {activePost.mediaUrl && activePost.mediaType === "photo" && (
              <div className="overflow-hidden rounded-xl border border-border bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activePost.mediaUrl}
                  alt="Featured post preview"
                  className="h-32 w-full object-cover"
                />
              </div>
            )}

            <p className="line-clamp-3 text-xs leading-relaxed text-foreground">
              {activePost.content}
            </p>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1">
                {posts.map((post, idx) => (
                  <button
                    key={post.id}
                    type="button"
                    aria-label={`View featured post ${idx + 1}`}
                    onClick={() => setActiveIndex(idx)}
                    className={
                      idx === safeIndex
                        ? "h-1.5 w-4 rounded-full bg-primary-hover transition-all"
                        : "size-1.5 rounded-full bg-border transition-all"
                    }
                  />
                ))}
              </div>
              <a
                href={`#post-${activePost.id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline hover:decoration-primary hover:decoration-2"
              >
                {t.home.jumpToPost}
                <ArrowRight className="size-3" />
              </a>
            </div>
          </motion.div>
        </AnimatePresence>
      </CardContent>
    </Card>
  )
}
