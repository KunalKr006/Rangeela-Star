import { createClient } from "@/lib/supabase/server"
import { SAMPLE_ANNOUNCEMENTS, SAMPLE_POSTS } from "@/lib/home-data"
import {
  SAMPLE_MATCHES,
  SAMPLE_MATCH_EVENTS,
  SAMPLE_TEAMS,
  SAMPLE_TOURNAMENT_RECORDS,
  type AnnouncementRecord,
  type MatchDetailPagePayload,
  type MatchEventRecord,
  type MatchRecord,
  type MediaGalleryItem,
  type TournamentCardRecord,
  type TournamentDetailPayload,
  type TournamentTeamItem,
  type TournamentsPagePayload,
} from "@/lib/tournament-types"
import type { MatchRow, TeamRow, TournamentRow } from "@/types/database"

function mapMatchRows(
  matchRows: MatchRow[],
  teamMap: Map<string, TeamRow>,
  tournamentNameMap: Map<string, string>
): MatchRecord[] {
  return matchRows.map((m) => {
    const teamA = teamMap.get(m.team_a_id)
    const teamB = teamMap.get(m.team_b_id)
    return {
      id: m.id,
      tournamentId: m.tournament_id,
      tournamentName:
        tournamentNameMap.get(m.tournament_id) ?? "Rangeela Star Tournament",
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
}

function mapTournamentRows(
  rows: TournamentRow[],
  teams: TeamRow[]
): TournamentCardRecord[] {
  const countMap = new Map<string, number>()
  for (const team of teams) {
    countMap.set(team.tournament_id, (countMap.get(team.tournament_id) ?? 0) + 1)
  }
  return rows.map((t) => ({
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
    teamCount: countMap.get(t.id) ?? 0,
    isSample: false,
  }))
}

function buildSampleTournamentsPayload(): TournamentsPagePayload {
  const teamsByTournament: Record<string, TournamentTeamItem[]> = {}
  for (const team of SAMPLE_TEAMS) {
    teamsByTournament[team.tournamentId] = [
      ...(teamsByTournament[team.tournamentId] ?? []),
      team,
    ]
  }
  return {
    tournaments: SAMPLE_TOURNAMENT_RECORDS,
    upcomingMatches: SAMPLE_MATCHES.filter((m) => m.status === "upcoming"),
    matchResults: SAMPLE_MATCHES.filter((m) => m.status !== "upcoming"),
    teamsByTournament,
    usingSampleData: false,
  }
}

export async function getTournamentsPageData(): Promise<TournamentsPagePayload> {
  const supabase = await createClient()
  if (!supabase) {
    return buildSampleTournamentsPayload()
  }

  const [tournamentsRes, teamsRes, matchesRes] = await Promise.all([
    supabase
      .from("tournaments")
      .select("*")
      .order("start_date", { ascending: true }),
    supabase.from("teams").select("*").order("name", { ascending: true }),
    supabase
      .from("matches")
      .select("*")
      .order("match_date", { ascending: true }),
  ])

  const dbTournaments = tournamentsRes.data ?? []
  const dbTeams = teamsRes.data ?? []
  const dbMatches = matchesRes.data ?? []

  if (dbTournaments.length === 0 && dbMatches.length === 0) {
    return buildSampleTournamentsPayload()
  }

  const teamMap = new Map(dbTeams.map((t) => [t.id, t]))
  const tournamentNameMap = new Map(dbTournaments.map((t) => [t.id, t.name]))

  const tournaments =
    dbTournaments.length > 0
      ? mapTournamentRows(dbTournaments, dbTeams)
      : SAMPLE_TOURNAMENT_RECORDS

  const matches =
    dbMatches.length > 0
      ? mapMatchRows(dbMatches, teamMap, tournamentNameMap)
      : SAMPLE_MATCHES

  const teamsByTournament: Record<string, TournamentTeamItem[]> = {}
  for (const team of dbTeams) {
    const item: TournamentTeamItem = {
      id: team.id,
      tournamentId: team.tournament_id,
      name: team.name,
      logoUrl: team.logo_url,
      captainName: team.captain_name,
    }
    teamsByTournament[team.tournament_id] = [
      ...(teamsByTournament[team.tournament_id] ?? []),
      item,
    ]
  }

  return {
    tournaments,
    upcomingMatches: matches.filter((m) => m.status === "upcoming"),
    matchResults: matches
      .filter((m) => m.status !== "upcoming")
      .sort((a, b) => b.matchDate.localeCompare(a.matchDate)),
    teamsByTournament,
    usingSampleData: false,
  }
}

export async function getTournamentDetailById(
  id: string
): Promise<TournamentDetailPayload | null> {
  const sampleTournament = SAMPLE_TOURNAMENT_RECORDS.find((t) => t.id === id)
  if (sampleTournament) {
    const teams = SAMPLE_TEAMS.filter((team) => team.tournamentId === id)
    const matches = SAMPLE_MATCHES.filter((m) => m.tournamentId === id)
    const matchIds = new Set(matches.map((m) => m.id))
    const events = SAMPLE_MATCH_EVENTS.filter((e) => matchIds.has(e.matchId))
    const gallery: MediaGalleryItem[] = SAMPLE_POSTS.filter(
      (p) => p.tournamentId === id && p.mediaUrl && p.mediaType !== "text"
    ).map((p) => ({
      id: p.id,
      mediaUrl: p.mediaUrl!,
      mediaType: p.mediaType as "photo" | "video",
      caption: p.content,
      authorName: p.author.fullName,
      createdAt: p.createdAt,
    }))
    const announcements: AnnouncementRecord[] = SAMPLE_ANNOUNCEMENTS.filter(
      (a) => a.tournamentId === id || a.tournamentId === null
    )
    return {
      tournament: sampleTournament,
      teams,
      matches,
      events,
      gallery,
      announcements,
    }
  }

  const supabase = await createClient()
  if (!supabase) return null

  const { data: tournamentRow } = await supabase
    .from("tournaments")
    .select("*")
    .eq("id", id)
    .maybeSingle()

  if (!tournamentRow) return null

  const [teamsRes, matchesRes, postsRes, announcementsRes] = await Promise.all([
    supabase
      .from("teams")
      .select("*")
      .eq("tournament_id", id)
      .order("name", { ascending: true }),
    supabase
      .from("matches")
      .select("*")
      .eq("tournament_id", id)
      .order("match_date", { ascending: true }),
    supabase
      .from("posts")
      .select("*")
      .eq("tournament_id", id)
      .neq("media_type", "text")
      .not("media_url", "is", null)
      .order("created_at", { ascending: false })
      .limit(24),
    supabase
      .from("announcements")
      .select("*")
      .eq("tournament_id", id)
      .order("created_at", { ascending: false })
      .limit(10),
  ])

  const dbTeams = teamsRes.data ?? []
  const dbMatches = matchesRes.data ?? []
  const matchIds = dbMatches.map((m) => m.id)

  const eventsRes =
    matchIds.length > 0
      ? await supabase
          .from("match_events")
          .select("*")
          .in("match_id", matchIds)
          .order("minute", { ascending: true })
      : { data: [] }

  const postRows = postsRes.data ?? []
  const authorIds = Array.from(new Set(postRows.map((p) => p.user_id)))
  const profilesRes =
    authorIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name, username")
          .in("id", authorIds)
      : { data: [] }

  const authorMap = new Map(
    (profilesRes.data ?? []).map((p) => [
      p.id,
      p.full_name || p.username || "Athlete",
    ])
  )

  const teamMap = new Map(dbTeams.map((t) => [t.id, t]))
  const tournamentNameMap = new Map([[tournamentRow.id, tournamentRow.name]])

  const teams: TournamentTeamItem[] = dbTeams.map((t) => ({
    id: t.id,
    tournamentId: t.tournament_id,
    name: t.name,
    logoUrl: t.logo_url,
    captainName: t.captain_name,
  }))

  const matches = mapMatchRows(dbMatches, teamMap, tournamentNameMap)

  const events: MatchEventRecord[] = (eventsRes.data ?? []).map((e) => ({
    id: e.id,
    matchId: e.match_id,
    teamId: e.team_id,
    teamName: teamMap.get(e.team_id)?.name ?? "Team",
    playerName: e.player_name,
    minute: e.minute,
    eventType: e.event_type,
  }))

  const gallery: MediaGalleryItem[] = postRows
    .filter((p) => Boolean(p.media_url) && p.media_type !== "text")
    .map((p) => ({
      id: p.id,
      mediaUrl: p.media_url!,
      mediaType: p.media_type as "photo" | "video",
      caption: p.content,
      authorName: authorMap.get(p.user_id) ?? "Community Athlete",
      createdAt: p.created_at,
    }))

  const announcements: AnnouncementRecord[] = (announcementsRes.data ?? []).map(
    (a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      tournamentId: a.tournament_id,
      matchId: a.match_id,
      createdAt: a.created_at,
    })
  )

  return {
    tournament: mapTournamentRows([tournamentRow], dbTeams)[0],
    teams,
    matches,
    events,
    gallery,
    announcements,
  }
}

export async function getMatchDetailPageData(
  id: string
): Promise<MatchDetailPagePayload | null> {
  const sampleMatch = SAMPLE_MATCHES.find((m) => m.id === id)
  if (sampleMatch) {
    const events = SAMPLE_MATCH_EVENTS.filter((e) => e.matchId === id)
    const teams = SAMPLE_TEAMS.filter(
      (t) => t.id === sampleMatch.teamAId || t.id === sampleMatch.teamBId
    )
    const announcements = SAMPLE_ANNOUNCEMENTS.filter(
      (a) =>
        a.matchId === id ||
        a.tournamentId === sampleMatch.tournamentId ||
        a.tournamentId === null
    )
    const gallery: MediaGalleryItem[] = SAMPLE_POSTS.filter(
      (p) =>
        p.tournamentId === sampleMatch.tournamentId &&
        p.mediaUrl &&
        p.mediaType !== "text"
    ).map((p) => ({
      id: p.id,
      mediaUrl: p.mediaUrl!,
      mediaType: p.mediaType as "photo" | "video",
      caption: p.content,
      authorName: p.author.fullName,
      createdAt: p.createdAt,
    }))

    return { match: sampleMatch, events, announcements, gallery, teams }
  }

  const supabase = await createClient()
  if (!supabase) return null

  const { data: matchRow } = await supabase
    .from("matches")
    .select("*")
    .eq("id", id)
    .maybeSingle()

  if (!matchRow) return null

  const [teamsRes, tournamentRes, eventsRes, announcementsRes, postsRes] =
    await Promise.all([
      supabase
        .from("teams")
        .select("*")
        .in("id", [matchRow.team_a_id, matchRow.team_b_id]),
      supabase
        .from("tournaments")
        .select("id, name")
        .eq("id", matchRow.tournament_id)
        .maybeSingle(),
      supabase
        .from("match_events")
        .select("*")
        .eq("match_id", matchRow.id)
        .order("minute", { ascending: true }),
      supabase
        .from("announcements")
        .select("*")
        .or(
          `match_id.eq.${matchRow.id},tournament_id.eq.${matchRow.tournament_id}`
        )
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("posts")
        .select("*")
        .eq("tournament_id", matchRow.tournament_id)
        .neq("media_type", "text")
        .not("media_url", "is", null)
        .order("created_at", { ascending: false })
        .limit(16),
    ])

  const dbTeams = teamsRes.data ?? []
  const teamMap = new Map(dbTeams.map((t) => [t.id, t]))
  const tournamentNameMap = new Map(
    tournamentRes.data
      ? [[tournamentRes.data.id, tournamentRes.data.name]]
      : []
  )

  const mappedMatch = mapMatchRows([matchRow], teamMap, tournamentNameMap)[0]

  const postRows = postsRes.data ?? []
  const authorIds = Array.from(new Set(postRows.map((p) => p.user_id)))
  const profilesRes =
    authorIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name, username")
          .in("id", authorIds)
      : { data: [] }

  const authorMap = new Map(
    (profilesRes.data ?? []).map((p) => [
      p.id,
      p.full_name || p.username || "Athlete",
    ])
  )

  return {
    match: mappedMatch,
    events: (eventsRes.data ?? []).map((e) => ({
      id: e.id,
      matchId: e.match_id,
      teamId: e.team_id,
      teamName: teamMap.get(e.team_id)?.name ?? "Team",
      playerName: e.player_name,
      minute: e.minute,
      eventType: e.event_type,
    })),
    announcements: (announcementsRes.data ?? []).map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      tournamentId: a.tournament_id,
      matchId: a.match_id,
      createdAt: a.created_at,
    })),
    gallery: postRows
      .filter((p) => Boolean(p.media_url) && p.media_type !== "text")
      .map((p) => ({
        id: p.id,
        mediaUrl: p.media_url!,
        mediaType: p.media_type as "photo" | "video",
        caption: p.content,
        authorName: authorMap.get(p.user_id) ?? "Community Athlete",
        createdAt: p.created_at,
      })),
    teams: dbTeams.map((t) => ({
      id: t.id,
      tournamentId: t.tournament_id,
      name: t.name,
      logoUrl: t.logo_url,
      captainName: t.captain_name,
    })),
  }
}
