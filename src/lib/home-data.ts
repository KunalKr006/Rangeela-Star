import { createClient } from "@/lib/supabase/server"
import type {
  HomeAnnouncementItem,
  HomeMatchResultItem,
  HomePageData,
  HomePostAuthor,
  HomePostItem,
  HomeTournamentCardItem,
} from "@/lib/home-types"

export type {
  HomeAnnouncementItem,
  HomeMatchResultItem,
  HomePageData,
  HomePostAuthor,
  HomePostComment,
  HomePostItem,
  HomeTournamentCardItem,
} from "@/lib/home-types"

export const SAMPLE_UPCOMING_TOURNAMENTS: HomeTournamentCardItem[] = []

export const SAMPLE_RECENT_MATCHES: HomeMatchResultItem[] = []

export const SAMPLE_ANNOUNCEMENTS: HomeAnnouncementItem[] = []

export const SAMPLE_POSTS: HomePostItem[] = []

export async function getHomePageData(): Promise<HomePageData> {
  const supabase = await createClient()
  if (!supabase) {
    return {
      tournaments: [],
      posts: [],
      featuredPosts: [],
      recentMatches: [],
      announcements: [],
      usingSampleData: false,
    }
  }

  const [
    authRes,
    tournamentsRes,
    postsRes,
    matchesRes,
    announcementsRes,
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("tournaments")
      .select("*")
      .in("status", ["upcoming", "ongoing"])
      .order("start_date", { ascending: true })
      .limit(6),
    supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("matches")
      .select("*")
      .in("status", ["live", "completed"])
      .order("match_date", { ascending: false })
      .limit(4),
    supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(4),
  ])

  const currentUserId = authRes.data.user?.id ?? null

  const dbTournaments = tournamentsRes.data ?? []
  const tournaments: HomeTournamentCardItem[] =
    dbTournaments.length > 0
      ? dbTournaments.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          posterUrl: item.poster_url ?? item.banner_url,
          startDate: item.start_date,
          endDate: item.end_date,
          venue: item.venue,
          status: item.status,
          registrationStatus: item.registration_status,
          entryFee: Number(item.entry_fee ?? 0),
        }))
      : SAMPLE_UPCOMING_TOURNAMENTS

  const dbPosts = postsRes.data ?? []
  let posts: HomePostItem[] = SAMPLE_POSTS

  if (dbPosts.length > 0) {
    const postIds = dbPosts.map((p) => p.id)
    const tournamentIds = Array.from(
      new Set(
        dbPosts
          .map((p) => p.tournament_id)
          .filter((id): id is string => Boolean(id))
      )
    )

    const [likesRes, commentsRes, postTournamentsRes] = await Promise.all([
      supabase.from("post_likes").select("*").in("post_id", postIds),
      supabase
        .from("post_comments")
        .select("*")
        .in("post_id", postIds)
        .order("created_at", { ascending: true }),
      tournamentIds.length > 0
        ? supabase
            .from("tournaments")
            .select("id, name")
            .in("id", tournamentIds)
        : Promise.resolve({ data: [] as Array<{ id: string; name: string }> }),
    ])

    const allLikes = likesRes.data ?? []
    const allComments = commentsRes.data ?? []
    const profileIds = Array.from(
      new Set([
        ...dbPosts.map((p) => p.user_id),
        ...allComments.map((c) => c.user_id),
      ])
    )

    const profilesRes =
      profileIds.length > 0
        ? await supabase
            .from("profiles")
            .select("id, full_name, username, avatar_url, role")
            .in("id", profileIds)
        : { data: [] }

    const profileMap = new Map(
      (profilesRes.data ?? []).map((prof) => [prof.id, prof])
    )
    const tournamentNameMap = new Map(
      (postTournamentsRes.data ?? []).map((t) => [t.id, t.name])
    )

    const toAuthor = (userId: string): HomePostAuthor => {
      const prof = profileMap.get(userId)
      return {
        id: userId,
        fullName: prof?.full_name || prof?.username || "Community Athlete",
        username: prof?.username ?? null,
        avatarUrl: prof?.avatar_url ?? null,
        role: prof?.role ?? "user",
      }
    }

    posts = dbPosts.map((post) => {
      const likesForPost = allLikes.filter((like) => like.post_id === post.id)
      const commentsForPost = allComments
        .filter((comment) => comment.post_id === post.id)
        .map((comment) => ({
          id: comment.id,
          postId: comment.post_id,
          content: comment.content,
          createdAt: comment.created_at,
          author: toAuthor(comment.user_id),
        }))

      return {
        id: post.id,
        content: post.content,
        mediaUrl: post.media_url,
        mediaType: post.media_type,
        isFeatured: post.is_featured,
        createdAt: post.created_at,
        tournamentId: post.tournament_id,
        tournamentName: post.tournament_id
          ? tournamentNameMap.get(post.tournament_id) ?? null
          : null,
        author: toAuthor(post.user_id),
        likeCount: likesForPost.length,
        likedByMe: Boolean(
          currentUserId &&
            likesForPost.some((like) => like.user_id === currentUserId)
        ),
        comments: commentsForPost,
        isSample: false,
      }
    })
  }

  const dbMatches = matchesRes.data ?? []
  let recentMatches: HomeMatchResultItem[] = SAMPLE_RECENT_MATCHES

  if (dbMatches.length > 0) {
    const teamIds = Array.from(
      new Set(dbMatches.flatMap((m) => [m.team_a_id, m.team_b_id]))
    )
    const matchTournamentIds = Array.from(
      new Set(dbMatches.map((m) => m.tournament_id))
    )

    const [teamsRes, matchTournamentsRes] = await Promise.all([
      teamIds.length > 0
        ? supabase.from("teams").select("id, name").in("id", teamIds)
        : Promise.resolve({ data: [] as Array<{ id: string; name: string }> }),
      matchTournamentIds.length > 0
        ? supabase
            .from("tournaments")
            .select("id, name")
            .in("id", matchTournamentIds)
        : Promise.resolve({ data: [] as Array<{ id: string; name: string }> }),
    ])

    const teamMap = new Map((teamsRes.data ?? []).map((t) => [t.id, t.name]))
    const tMap = new Map(
      (matchTournamentsRes.data ?? []).map((t) => [t.id, t.name])
    )

    recentMatches = dbMatches.map((match) => ({
      id: match.id,
      tournamentId: match.tournament_id,
      tournamentName: tMap.get(match.tournament_id) ?? "Tournament Match",
      teamAName: teamMap.get(match.team_a_id) ?? "Team A",
      teamBName: teamMap.get(match.team_b_id) ?? "Team B",
      scoreA: match.score_a,
      scoreB: match.score_b,
      status: match.status,
      matchDate: match.match_date,
      venue: match.venue,
      stage: match.stage,
      motmPlayer: match.motm_player,
      description: match.description,
    }))
  }

  const dbAnnouncements = announcementsRes.data ?? []
  const announcements: HomeAnnouncementItem[] =
    dbAnnouncements.length > 0
      ? dbAnnouncements.map((item) => ({
          id: item.id,
          title: item.title,
          body: item.body,
          tournamentId: item.tournament_id,
          matchId: item.match_id,
          createdAt: item.created_at,
        }))
      : SAMPLE_ANNOUNCEMENTS

  const featuredPosts = posts.filter((post) => post.isFeatured)
  const usingSampleData = false

  return {
    tournaments,
    posts,
    featuredPosts:
      featuredPosts.length > 0 ? featuredPosts : posts.slice(0, 2),
    recentMatches,
    announcements,
    usingSampleData,
  }
}
