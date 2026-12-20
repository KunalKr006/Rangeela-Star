"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { Flame, Plus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PostCard } from "@/components/home/post-card"
import { CreatePostModal } from "@/components/home/create-post-modal"
import { useAuth } from "@/components/auth/auth-provider"
import { useLanguage } from "@/components/i18n/language-provider"
import type { HomePostItem, HomeTournamentCardItem } from "@/lib/home-types"

type FeedFilter = "all" | "photo" | "video" | "featured"

export function CommunityFeedSection({
  initialPosts,
  tournaments,
}: {
  initialPosts: HomePostItem[]
  tournaments: HomeTournamentCardItem[]
}) {
  const { user, profile } = useAuth()
  const { t } = useLanguage()
  const isAdmin = Boolean(user && profile?.role === "admin")
  const [posts, setPosts] = useState<HomePostItem[]>(initialPosts)
  const [filter, setFilter] = useState<FeedFilter>("all")
  const [createOpen, setCreateOpen] = useState(false)

  const filterOptions: Array<{ value: FeedFilter; label: string }> = [
    { value: "all", label: t.home.allPosts },
    { value: "photo", label: t.home.photos },
    { value: "video", label: t.home.videos },
    { value: "featured", label: t.common.featured },
  ]

  const filteredPosts = useMemo(() => {
    switch (filter) {
      case "photo":
        return posts.filter((post) => post.mediaType === "photo")
      case "video":
        return posts.filter((post) => post.mediaType === "video")
      case "featured":
        return posts.filter((post) => post.isFeatured)
      default:
        return posts
    }
  }, [posts, filter])

  return (
    <section id="community-feed" className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Badge variant="highlight" className="gap-1">
            <Flame className="size-3 text-status-award" />
            {t.home.communityBadge}
          </Badge>
          <h2 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            {t.home.communityHeading}
          </h2>
        </div>

        {isAdmin && (
          <motion.div whileTap={{ scale: 0.96 }}>
            <Button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="w-full gap-1.5 sm:w-auto"
            >
              <Plus className="size-4" />
              {t.home.createPost}
            </Button>
          </motion.div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {filterOptions.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="xs"
            variant={filter === option.value ? "default" : "outline"}
            onClick={() => setFilter(option.value)}
            className={
              filter === option.value
                ? "rounded-full"
                : "rounded-full bg-white hover:border-primary-hover hover:bg-highlight"
            }
          >
            {option.label}
          </Button>
        ))}
      </div>

      {filteredPosts.length > 0 ? (
        <div className="space-y-4">
          {filteredPosts.map((post, index) => (
            <PostCard key={post.id} post={post} index={index} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="text-sm font-bold text-foreground">
            {t.home.noPostsTitle}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t.home.noPostsSubtitle}
          </p>
          {isAdmin && (
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="mt-3 gap-1.5"
            >
              <Plus className="size-3.5" />
              {t.home.createPost}
            </Button>
          )}
        </div>
      )}

      {isAdmin && (
        <CreatePostModal
          open={createOpen}
          onOpenChange={setCreateOpen}
          tournaments={tournaments}
          onPostCreated={(newPost) => setPosts((prev) => [newPost, ...prev])}
        />
      )}
    </section>
  )
}
