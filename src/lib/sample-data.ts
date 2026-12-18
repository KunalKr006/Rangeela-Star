export type TournamentStatus = "LIVE" | "Open" | "Completed"

export interface TournamentItem {
  id: string
  title: string
  sport: "Football"
  city: string
  venue: string
  dateLabel: string
  status: TournamentStatus
  teamsRegistered: number
  maxTeams: number
  prizePool: string
  awardBadge?: string
}

export interface NotificationItem {
  id: string
  title: string
  description: string
  timeAgo: string
  category: "live" | "open" | "award"
  unread: boolean
  href: string
}

export const SAMPLE_TOURNAMENTS: TournamentItem[] = []

export const INITIAL_NOTIFICATIONS: NotificationItem[] = []
