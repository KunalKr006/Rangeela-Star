import type {
  MatchStatus,
  MediaType,
  RegistrationStatus,
  TournamentStatus,
  UserRole,
} from "@/types/database"

export interface HomeTournamentCardItem {
  id: string
  name: string
  description: string | null
  posterUrl: string | null
  startDate: string
  endDate: string
  venue: string
  status: TournamentStatus
  registrationStatus: RegistrationStatus
  entryFee: number
}

export interface HomePostAuthor {
  id: string
  fullName: string
  username: string | null
  avatarUrl: string | null
  role: UserRole
}

export interface HomePostComment {
  id: string
  postId: string
  content: string
  createdAt: string
  author: HomePostAuthor
}

export interface HomePostItem {
  id: string
  content: string
  mediaUrl: string | null
  mediaType: MediaType
  isFeatured: boolean
  createdAt: string
  tournamentId: string | null
  tournamentName: string | null
  author: HomePostAuthor
  likeCount: number
  likedByMe: boolean
  comments: HomePostComment[]
  isSample?: boolean
}

export interface HomeMatchResultItem {
  id: string
  tournamentId: string
  tournamentName: string
  teamAName: string
  teamBName: string
  scoreA: number
  scoreB: number
  status: MatchStatus
  matchDate: string
  venue: string
  stage: string
  motmPlayer: string | null
  description: string | null
}

export interface HomeAnnouncementItem {
  id: string
  title: string
  body: string
  tournamentId: string | null
  matchId: string | null
  createdAt: string
}

export interface MatchEventDetailItem {
  id: string
  teamName: string
  playerName: string
  minute: number
  eventType: "goal" | "card"
}

export interface MatchDetailPayload {
  match: HomeMatchResultItem
  events: MatchEventDetailItem[]
}

export interface HomePageData {
  tournaments: HomeTournamentCardItem[]
  posts: HomePostItem[]
  featuredPosts: HomePostItem[]
  recentMatches: HomeMatchResultItem[]
  announcements: HomeAnnouncementItem[]
  usingSampleData: boolean
}

export function formatShortDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(isoDate))
  } catch {
    return isoDate
  }
}
