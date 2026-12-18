import type {
  MatchEventType,
  MatchStatus,
  MediaType,
  RegistrationStatus,
  TournamentStatus,
} from "@/types/database"

export interface TournamentTeamItem {
  id: string
  tournamentId: string
  name: string
  logoUrl: string | null
  captainName: string
}

export interface TournamentCardRecord {
  id: string
  name: string
  description: string | null
  posterUrl: string | null
  bannerUrl: string | null
  startDate: string
  endDate: string
  venue: string
  status: TournamentStatus
  registrationStatus: RegistrationStatus
  entryFee: number
  teamCount: number
  isSample?: boolean
}

export interface MatchRecord {
  id: string
  tournamentId: string
  tournamentName: string
  teamAId: string
  teamBId: string
  teamAName: string
  teamBName: string
  teamALogoUrl: string | null
  teamBLogoUrl: string | null
  teamACaptain: string | null
  teamBCaptain: string | null
  matchDate: string
  venue: string
  status: MatchStatus
  description: string | null
  scoreA: number
  scoreB: number
  motmPlayer: string | null
  stage: string
  isSample?: boolean
}

export interface MatchEventRecord {
  id: string
  matchId: string
  teamId: string
  teamName: string
  playerName: string
  minute: number
  eventType: MatchEventType
}

export interface MediaGalleryItem {
  id: string
  mediaUrl: string
  mediaType: Exclude<MediaType, "text">
  caption: string
  authorName: string
  createdAt: string
}

export interface AnnouncementRecord {
  id: string
  title: string
  body: string
  tournamentId: string | null
  matchId: string | null
  createdAt: string
}

export interface PointsTableRow {
  teamId: string
  teamName: string
  logoUrl: string | null
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  goalDiff: number
  points: number
}

export interface TournamentsPagePayload {
  tournaments: TournamentCardRecord[]
  upcomingMatches: MatchRecord[]
  matchResults: MatchRecord[]
  teamsByTournament: Record<string, TournamentTeamItem[]>
  usingSampleData: boolean
}

export interface TournamentDetailPayload {
  tournament: TournamentCardRecord
  teams: TournamentTeamItem[]
  matches: MatchRecord[]
  events: MatchEventRecord[]
  gallery: MediaGalleryItem[]
  announcements: AnnouncementRecord[]
}

export interface MatchDetailPagePayload {
  match: MatchRecord
  events: MatchEventRecord[]
  announcements: AnnouncementRecord[]
  gallery: MediaGalleryItem[]
  teams: TournamentTeamItem[]
}

export const SAMPLE_TOURNAMENT_RECORDS: TournamentCardRecord[] = []

export const SAMPLE_TEAMS: TournamentTeamItem[] = []

export const SAMPLE_MATCHES: MatchRecord[] = []

export const SAMPLE_MATCH_EVENTS: MatchEventRecord[] = []

export function formatTournamentDateRange(startIso: string, endIso: string): string {
  try {
    const start = new Date(startIso)
    const end = new Date(endIso)
    const fmt = new Intl.DateTimeFormat("en-IN", {
      month: "short",
      day: "numeric",
    })
    return `${fmt.format(start)} - ${fmt.format(end)}`
  } catch {
    return startIso
  }
}

export function formatMatchDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function computePointsTable(
  teams: TournamentTeamItem[],
  matches: MatchRecord[]
): PointsTableRow[] {
  const tableMap = new Map<string, PointsTableRow>()

  for (const team of teams) {
    tableMap.set(team.id, {
      teamId: team.id,
      teamName: team.name,
      logoUrl: team.logoUrl,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDiff: 0,
      points: 0,
    })
  }

  for (const match of matches) {
    if (match.status !== "completed") continue

    const rowA = tableMap.get(match.teamAId)
    const rowB = tableMap.get(match.teamBId)
    if (!rowA || !rowB) continue

    rowA.played += 1
    rowB.played += 1
    rowA.goalsFor += match.scoreA
    rowA.goalsAgainst += match.scoreB
    rowB.goalsFor += match.scoreB
    rowB.goalsAgainst += match.scoreA

    if (match.scoreA > match.scoreB) {
      rowA.won += 1
      rowA.points += 3
      rowB.lost += 1
    } else if (match.scoreB > match.scoreA) {
      rowB.won += 1
      rowB.points += 3
      rowA.lost += 1
    } else {
      rowA.drawn += 1
      rowB.drawn += 1
      rowA.points += 1
      rowB.points += 1
    }

    rowA.goalDiff = rowA.goalsFor - rowA.goalsAgainst
    rowB.goalDiff = rowB.goalsFor - rowB.goalsAgainst
  }

  return Array.from(tableMap.values()).sort(
    (a, b) =>
      b.points - a.points ||
      b.goalDiff - a.goalDiff ||
      b.goalsFor - a.goalsFor ||
      a.teamName.localeCompare(b.teamName)
  )
}

export function groupKnockoutStages(matches: MatchRecord[]): Array<{
  stageTitle: string
  matches: MatchRecord[]
}> {
  const qf = matches.filter((m) => /quarter/i.test(m.stage))
  const sf = matches.filter((m) => /semi/i.test(m.stage))
  const final = matches.filter((m) => /^final$/i.test(m.stage.trim()) || /grand final/i.test(m.stage))
  const otherKnockout = matches.filter(
    (m) =>
      !/group/i.test(m.stage) &&
      !qf.includes(m) &&
      !sf.includes(m) &&
      !final.includes(m)
  )

  const rounds: Array<{ stageTitle: string; matches: MatchRecord[] }> = []
  if (qf.length > 0) rounds.push({ stageTitle: "Quarter-Finals", matches: qf })
  if (sf.length > 0) rounds.push({ stageTitle: "Semi-Finals", matches: sf })
  if (otherKnockout.length > 0) {
    rounds.push({ stageTitle: "Elimination", matches: otherKnockout })
  }
  if (final.length > 0) rounds.push({ stageTitle: "Grand Final", matches: final })

  return rounds
}
