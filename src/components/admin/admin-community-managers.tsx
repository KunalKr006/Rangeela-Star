"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  CalendarPlus,
  CheckCircle2,
  Edit3,
  Flag,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  EditMatchModal,
  PostMatchModal,
  UpdateMatchResultModal,
} from "@/components/tournaments/organizer-match-modals"
import { MatchStatusBadge } from "@/components/tournaments/match-card"
import { useLanguage } from "@/components/i18n/language-provider"
import { createClient } from "@/lib/supabase/client"
import type { AdminPostItem, AdminReportedPostItem } from "@/lib/admin-types"
import {
  formatMatchDateTime,
  type MatchRecord,
  type TournamentCardRecord,
  type TournamentTeamItem,
} from "@/lib/tournament-types"
import { getDisplayInitials, getDisplayName } from "@/lib/user-display"
import type { ProfileRow, UserRole } from "@/types/database"

export function MatchesManager({
  matches,
  setMatches,
  tournaments,
  teamsByTournament,
}: {
  matches: MatchRecord[]
  setMatches: React.Dispatch<React.SetStateAction<MatchRecord[]>>
  tournaments: TournamentCardRecord[]
  teamsByTournament: Record<string, TournamentTeamItem[]>
}) {
  const router = useRouter()
  const { t } = useLanguage()
  const [postOpen, setPostOpen] = useState(false)
  const [editMatch, setEditMatch] = useState<MatchRecord | null>(null)
  const [resultMatch, setResultMatch] = useState<MatchRecord | null>(null)

  const handleDeleteMatch = async (id: string) => {
    const supabase = createClient()
    if (!supabase) return
    const { error } = await supabase.from("matches").delete().eq("id", id)
    if (error) {
      toast.error("Failed to delete match", { description: error.message })
      return
    }
    setMatches((prev) => prev.filter((m) => m.id !== id))
    toast.success("Match deleted")
    router.refresh()
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-surface px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-extrabold">
          <Trophy className="size-4 text-primary-hover" />
          {t.admin.matchesTitle} ({matches.length})
        </CardTitle>
        <Button
          type="button"
          size="sm"
          onClick={() => setPostOpen(true)}
          className="gap-1.5"
        >
          <CalendarPlus className="size-3.5" />
          {t.admin.postMatch}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 p-5">
        {matches.length > 0 ? (
          matches.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface/60 p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <MatchStatusBadge status={m.status} />
                  <Badge variant="outline" className="bg-white text-[10px]">
                    {m.stage}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatMatchDateTime(m.matchDate)}
                  </span>
                </div>
                <p className="text-sm font-bold text-foreground">
                  {m.teamAName} ({m.scoreA}) vs {m.teamBName} ({m.scoreB})
                </p>
                <p className="text-xs text-muted-foreground">
                  {m.tournamentName} · {m.venue}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setEditMatch(m)}
                  className="gap-1 bg-white"
                >
                  <Edit3 className="size-3" />
                  {t.common.edit}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  onClick={() => setResultMatch(m)}
                  className="gap-1"
                >
                  <Trophy className="size-3" />
                  {t.tournaments.tabResults}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="destructive"
                  onClick={() => handleDeleteMatch(m.id)}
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
            {t.admin.noMatches}
          </p>
        )}
      </CardContent>

      {postOpen && (
        <PostMatchModal
          open={postOpen}
          onOpenChange={setPostOpen}
          tournaments={tournaments}
          teamsByTournament={teamsByTournament}
        />
      )}
      {editMatch && (
        <EditMatchModal
          key={editMatch.id}
          open={Boolean(editMatch)}
          onOpenChange={(open) => !open && setEditMatch(null)}
          match={editMatch}
        />
      )}
      {resultMatch && (
        <UpdateMatchResultModal
          key={resultMatch.id}
          open={Boolean(resultMatch)}
          onOpenChange={(open) => !open && setResultMatch(null)}
          match={resultMatch}
        />
      )}
    </Card>
  )
}

export function FeaturedPostsManager({
  posts,
  setPosts,
}: {
  posts: AdminPostItem[]
  setPosts: React.Dispatch<React.SetStateAction<AdminPostItem[]>>
}) {
  const router = useRouter()
  const { t } = useLanguage()

  const handleToggleFeatured = async (post: AdminPostItem) => {
    const supabase = createClient()
    if (!supabase) return

    const nextFeatured = !post.isFeatured
    const { error } = await supabase
      .from("posts")
      .update({ is_featured: nextFeatured })
      .eq("id", post.id)

    if (error) {
      toast.error("Failed to update featured flag", {
        description: error.message,
      })
      return
    }

    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id ? { ...p, isFeatured: nextFeatured } : p
      )
    )
    toast.success(
      nextFeatured
        ? "Pinned to Homepage Featured Posts"
        : "Removed from Homepage Featured Posts"
    )
    router.refresh()
  }

  const handleDeletePost = async (postId: string) => {
    const supabase = createClient()
    if (!supabase) return

    const { error } = await supabase.from("posts").delete().eq("id", postId)
    if (error) {
      toast.error("Failed to delete post", { description: error.message })
      return
    }
    setPosts((prev) => prev.filter((p) => p.id !== postId))
    toast.success("Post deleted")
    router.refresh()
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="border-b border-border bg-surface px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-extrabold">
          <Sparkles className="size-4 text-status-award" />
          {t.admin.featuredTitle} ({posts.filter((p) => p.isFeatured).length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 p-5">
        {posts.length > 0 ? (
          posts.map((post) => (
            <div
              key={post.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface/60 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-foreground">
                    {post.authorName}
                  </span>
                  <Badge variant="outline" className="bg-white text-[10px]">
                    {post.mediaType}
                  </Badge>
                  {post.isFeatured && (
                    <Badge variant="award" className="text-[10px]">
                      {t.admin.featured}
                    </Badge>
                  )}
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {post.content}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant={post.isFeatured ? "default" : "outline"}
                  onClick={() => handleToggleFeatured(post)}
                  className={post.isFeatured ? "gap-1" : "gap-1 bg-white"}
                >
                  <Sparkles className="size-3" />
                  {post.isFeatured ? t.admin.featured : t.admin.feature}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="destructive"
                  onClick={() => handleDeletePost(post.id)}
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
            {t.admin.noPosts}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export function ReportedPostsManager({
  reports,
  setReports,
  onPostDeleted,
}: {
  reports: AdminReportedPostItem[]
  setReports: React.Dispatch<React.SetStateAction<AdminReportedPostItem[]>>
  onPostDeleted: (postId: string) => void
}) {
  const router = useRouter()
  const { t } = useLanguage()

  const handleKeepPost = async (report: AdminReportedPostItem) => {
    const supabase = createClient()
    if (!supabase) return

    const { error } = await supabase
      .from("reported_posts")
      .update({ status: "dismissed" })
      .eq("id", report.id)

    if (error) {
      toast.error("Moderation failed", { description: error.message })
      return
    }
    setReports((prev) =>
      prev.map((r) => (r.id === report.id ? { ...r, status: "dismissed" } : r))
    )
    toast.success("Post approved & kept live")
    router.refresh()
  }

  const handleDeleteFlaggedPost = async (report: AdminReportedPostItem) => {
    const supabase = createClient()
    if (!supabase) return

    const { error: repErr } = await supabase
      .from("reported_posts")
      .update({ status: "resolved" })
      .eq("id", report.id)

    if (repErr) {
      toast.error("Failed to update report", { description: repErr.message })
      return
    }

    const { error: delErr } = await supabase
      .from("posts")
      .delete()
      .eq("id", report.postId)

    if (delErr) {
      toast.error("Report marked resolved, but post delete failed", {
        description: delErr.message,
      })
    } else {
      onPostDeleted(report.postId)
      toast.success("Flagged post deleted & report resolved")
    }

    setReports((prev) =>
      prev.map((r) => (r.id === report.id ? { ...r, status: "resolved" } : r))
    )
    router.refresh()
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="border-b border-border bg-surface px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-extrabold">
          <Flag className="size-4 text-status-live" />
          {t.admin.reportsTitle} ({reports.filter((r) => r.status === "pending").length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 p-5">
        {reports.length > 0 ? (
          reports.map((report) => (
            <div
              key={report.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-surface/60 p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      report.status === "pending"
                        ? "alert"
                        : report.status === "resolved"
                          ? "open"
                          : "secondary"
                    }
                    className="capitalize"
                  >
                    {t.status[report.status]}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {t.admin.reportedBy}: {report.reporterName}
                  </span>
                </div>
                <p className="text-xs font-bold text-foreground">
                  {t.admin.reason}: {report.reason}
                </p>
                {report.postContent && (
                  <p className="rounded-lg border border-border bg-white px-3 py-2 text-xs text-muted-foreground">
                    {report.postAuthorName ? `${report.postAuthorName}: ` : ""}
                    {report.postContent}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => handleKeepPost(report)}
                  className="gap-1 bg-white"
                >
                  <CheckCircle2 className="size-3.5 text-status-open" />
                  {t.admin.approveKeep}
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="destructive"
                  onClick={() => handleDeleteFlaggedPost(report)}
                  className="gap-1"
                >
                  <Trash2 className="size-3.5" />
                  {t.admin.deletePost}
                </Button>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            {t.admin.noReports}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export function UsersRolesManager({
  profiles,
  setProfiles,
  currentAdminId,
}: {
  profiles: ProfileRow[]
  setProfiles: React.Dispatch<React.SetStateAction<ProfileRow[]>>
  currentAdminId: string
}) {
  const router = useRouter()
  const { t } = useLanguage()
  const [search, setSearch] = useState("")

  const filtered = profiles.filter((p) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return [p.full_name ?? "", p.username ?? "", p.location ?? "", p.role]
      .join(" ")
      .toLowerCase()
      .includes(q)
  })

  const updateUserRole = async (member: ProfileRow, nextRole: UserRole) => {
    if (member.id === currentAdminId && nextRole !== "admin") {
      toast.warning("Safety guard", {
        description: "You cannot demote your own active admin session here.",
      })
      return
    }

    const supabase = createClient()
    if (!supabase) return

    const { error } = await supabase
      .from("profiles")
      .update({ role: nextRole })
      .eq("id", member.id)

    if (error) {
      toast.error("Role update failed", { description: error.message })
      return
    }

    setProfiles((prev) =>
      prev.map((p) => (p.id === member.id ? { ...p, role: nextRole } : p))
    )
    toast.success(`Updated ${member.full_name || member.username || "user"} to ${nextRole}`)
    router.refresh()
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="flex flex-col gap-3 border-b border-border bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 text-base font-extrabold">
          <Users className="size-4 text-primary-hover" />
          {t.admin.usersTitle} ({profiles.length})
        </CardTitle>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.admin.searchUsersPlaceholder}
            className="h-8 bg-white pl-8 text-xs"
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-border bg-surface/60 text-muted-foreground uppercase">
              <tr>
                <th className="px-5 py-3 font-bold">{t.admin.colAthlete}</th>
                <th className="px-4 py-3 font-bold">{t.admin.colLocation}</th>
                <th className="px-4 py-3 font-bold">{t.admin.colRole}</th>
                <th className="px-5 py-3 text-right font-bold">
                  {t.admin.colPermissions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-8 text-center text-xs text-muted-foreground"
                  >
                    {t.search.noResults}
                  </td>
                </tr>
              ) : filtered.map((member) => {
                const name = getDisplayName(
                  member.full_name,
                  member.username,
                  "User"
                )
                const isOrganizer = member.role === "organizer"
                return (
                  <tr key={member.id} className="hover:bg-surface/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar size="sm" className="size-8 ring-1 ring-primary">
                          {member.avatar_url && (
                            <AvatarImage src={member.avatar_url} alt={name} />
                          )}
                          <AvatarFallback className="bg-highlight text-[10px] font-bold">
                            {getDisplayInitials(name, member.username)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-bold text-foreground">{name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {member.username ? `@${member.username}` : member.id.slice(0, 8)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {member.location || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          member.role === "admin"
                            ? "award"
                            : isOrganizer
                              ? "open"
                              : "secondary"
                        }
                        className="capitalize"
                      >
                        {t.roles[member.role]}
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {member.role !== "admin" && (
                          <Button
                            type="button"
                            size="xs"
                            variant={isOrganizer ? "outline" : "default"}
                            onClick={() =>
                              updateUserRole(
                                member,
                                isOrganizer ? "user" : "organizer"
                              )
                            }
                            className="gap-1"
                          >
                            <UserCheck className="size-3" />
                            {isOrganizer
                              ? t.admin.revokeOrganizer
                              : t.admin.assignOrganizer}
                          </Button>
                        )}
                        <select
                          aria-label={`Set role for ${name}`}
                          value={member.role}
                          onChange={(e) =>
                            updateUserRole(member, e.target.value as UserRole)
                          }
                          className="h-7 rounded-md border border-input bg-white px-2 text-xs font-medium"
                        >
                          <option value="user">{t.roles.user}</option>
                          <option value="organizer">{t.roles.organizer}</option>
                          <option value="admin">{t.roles.admin}</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
