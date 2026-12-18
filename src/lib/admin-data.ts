import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import type {
  AdminDashboardPayload,
  AdminPostItem,
  AdminReportedPostItem,
} from "@/lib/admin-types"
import type {
  MatchRecord,
  TournamentCardRecord,
  TournamentTeamItem,
} from "@/lib/tournament-types"

export async function getAdminDashboardData(): Promise<AdminDashboardPayload> {
  const supabase = await createClient()
  if (!supabase) {
    redirect("/login?next=/admin")
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login?next=/admin")
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (currentProfile?.role !== "admin") {
    redirect("/profile?error=admin_required")
  }

  const [
    profilesRes,
    tournamentsRes,
    teamsRes,
    matchesRes,
    announcementsRes,
    postsRes,
    reportsRes,
    siteAboutRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("tournaments")
      .select("*")
      .order("start_date", { ascending: false })
      .limit(100),
    supabase.from("teams").select("*").order("name", { ascending: true }).limit(200),
    supabase
      .from("matches")
      .select("*")
      .order("match_date", { ascending: false })
      .limit(100),
    supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("reported_posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("site_about").select("*").limit(1).maybeSingle(),
  ])

  const profiles = profilesRes.data ?? []
  const tournamentRows = tournamentsRes.data ?? []
  const teamRows = teamsRes.data ?? []
  const matchRows = matchesRes.data ?? []
  const announcementRows = announcementsRes.data ?? []
  const postRows = postsRes.data ?? []
  const reportRows = reportsRes.data ?? []

  const profileMap = new Map(profiles.map((p) => [p.id, p]))
  const teamMap = new Map(teamRows.map((t) => [t.id, t]))
  const tournamentNameMap = new Map(tournamentRows.map((t) => [t.id, t.name]))

  const teamCounts = new Map<string, number>()
  const teamsByTournament: Record<string, TournamentTeamItem[]> = {}
  const teams: TournamentTeamItem[] = teamRows.map((t) => {
    teamCounts.set(t.tournament_id, (teamCounts.get(t.tournament_id) ?? 0) + 1)
    const item: TournamentTeamItem = {
      id: t.id,
      tournamentId: t.tournament_id,
      name: t.name,
      logoUrl: t.logo_url,
      captainName: t.captain_name,
    }
    teamsByTournament[t.tournament_id] = [
      ...(teamsByTournament[t.tournament_id] ?? []),
      item,
    ]
    return item
  })

  const tournaments: TournamentCardRecord[] = tournamentRows.map((t) => ({
    id: t.id,
    name: t.name,
    description: t.description,
    posterUrl: t.poster_url,
    bannerUrl: t.banner_url,
    startDate: t.start_date,
    endDate: t.end_date,
    venue: t.venue,
    status: t.status,
    registrationStatus: t.registration_status,
    entryFee: Number(t.entry_fee ?? 0),
    teamCount: teamCounts.get(t.id) ?? 0,
    isSample: false,
  }))

  const matches: MatchRecord[] = matchRows.map((m) => {
    const teamA = teamMap.get(m.team_a_id)
    const teamB = teamMap.get(m.team_b_id)
    return {
      id: m.id,
      tournamentId: m.tournament_id,
      tournamentName:
        tournamentNameMap.get(m.tournament_id) ?? "Tournament Match",
      teamAId: m.team_a_id,
      teamBId: m.team_b_id,
      teamAName: teamA?.name ?? "Team A",
      teamBName: teamB?.name ?? "Team B",
      teamALogoUrl: teamA?.logo_url ?? null,
      teamBLogoUrl: teamB?.logo_url ?? null,
      teamACaptain: teamA?.captain_name ?? null,
      teamBCaptain: teamB?.captain_name ?? null,
      matchDate: m.match_date,
      venue: m.venue,
      status: m.status,
      description: m.description,
      scoreA: m.score_a,
      scoreB: m.score_b,
      motmPlayer: m.motm_player,
      stage: m.stage,
      isSample: false,
    }
  })

  const posts: AdminPostItem[] = postRows.map((p) => {
    const author = profileMap.get(p.user_id)
    return {
      id: p.id,
      userId: p.user_id,
      authorName: author?.full_name || author?.username || "Athlete",
      authorUsername: author?.username ?? null,
      tournamentId: p.tournament_id,
      content: p.content,
      mediaUrl: p.media_url,
      mediaType: p.media_type,
      isFeatured: p.is_featured,
      createdAt: p.created_at,
    }
  })

  const postMap = new Map(posts.map((p) => [p.id, p]))
  const reports: AdminReportedPostItem[] = reportRows.map((r) => {
    const reporter = profileMap.get(r.reported_by)
    const flaggedPost = postMap.get(r.post_id)
    return {
      id: r.id,
      postId: r.post_id,
      reportedBy: r.reported_by,
      reporterName: reporter?.full_name || reporter?.username || r.reported_by,
      reason: r.reason,
      status: r.status,
      createdAt: r.created_at,
      postContent: flaggedPost?.content ?? null,
      postMediaUrl: flaggedPost?.mediaUrl ?? null,
      postAuthorName: flaggedPost?.authorName ?? null,
    }
  })

  const queryErrors = [
    profilesRes.error?.message,
    tournamentsRes.error?.message,
    teamsRes.error?.message,
    matchesRes.error?.message,
    announcementsRes.error?.message,
    postsRes.error?.message,
    reportsRes.error?.message,
    siteAboutRes.error?.message,
  ].filter((msg): msg is string => Boolean(msg))

  return {
    currentAdminId: user.id,
    stats: {
      totalUsers: profilesRes.count ?? profiles.length,
      activeTournaments: tournaments.filter(
        (t) => t.status === "upcoming" || t.status === "ongoing"
      ).length,
      liveMatches: matches.filter((m) => m.status === "live").length,
      pendingReports: reports.filter((r) => r.status === "pending").length,
    },
    profiles,
    tournaments,
    teams,
    teamsByTournament,
    matches,
    announcements: announcementRows,
    posts,
    reports,
    siteAbout: siteAboutRes.data ?? null,
    loadError: queryErrors.length > 0 ? queryErrors[0] : null,
  }
}
