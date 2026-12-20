import type { MatchRecord, TournamentCardRecord, TournamentTeamItem } from "@/lib/tournament-types"
import type {
  AnnouncementRow,
  MediaType,
  ProfileRow,
  SiteAboutRow,
} from "@/types/database"

export interface AdminPostItem {
  id: string
  userId: string
  authorName: string
  authorUsername: string | null
  tournamentId: string | null
  content: string
  mediaUrl: string | null
  mediaType: MediaType
  isFeatured: boolean
  createdAt: string
}

export interface AdminMediaObjectItem {
  key: string
  size: number
  lastModified: string | null
  publicUrl: string
  folder: string
}

export interface AdminDashboardPayload {
  currentAdminId: string
  stats: {
    totalUsers: number
    activeTournaments: number
    liveMatches: number
  }
  profiles: ProfileRow[]
  tournaments: TournamentCardRecord[]
  teams: TournamentTeamItem[]
  teamsByTournament: Record<string, TournamentTeamItem[]>
  matches: MatchRecord[]
  announcements: AnnouncementRow[]
  posts: AdminPostItem[]
  siteAbout: SiteAboutRow | null
  loadError?: string | null
}
