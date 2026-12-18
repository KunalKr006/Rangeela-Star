import { createClient } from "@/lib/supabase/server"
import type { Json } from "@/types/database"

export interface OrganizingTeamMember {
  name: string
  role: string
  city: string
  avatarUrl?: string
}

export interface JourneyMilestone {
  year: string
  title: string
  detail: string
}

export interface AboutPagePayload {
  founderInfo: string
  organizingTeam: OrganizingTeamMember[]
  milestones: JourneyMilestone[]
  contactEmail: string
  location: string
  stats: {
    tournaments: number
    matches: number
    athletes: number
    posts: number
  }
}

const DEFAULT_TEAM: OrganizingTeamMember[] = []

const DEFAULT_MILESTONES: JourneyMilestone[] = []

function parseTeamJson(raw: Json | undefined): OrganizingTeamMember[] {
  if (!Array.isArray(raw)) return DEFAULT_TEAM
  const parsed = raw
    .filter(
      (item): item is Record<string, Json> =>
        typeof item === "object" && item !== null && !Array.isArray(item)
    )
    .map((item) => ({
      name: typeof item.name === "string" ? item.name : "Team Member",
      role: typeof item.role === "string" ? item.role : "Organizer",
      city: typeof item.city === "string" ? item.city : "India",
      avatarUrl:
        typeof item.avatarUrl === "string" ? item.avatarUrl : undefined,
    }))

  return parsed.length > 0 ? parsed : DEFAULT_TEAM
}

function parseMilestonesJson(raw: Json | undefined): JourneyMilestone[] {
  if (!Array.isArray(raw)) return DEFAULT_MILESTONES
  const parsed = raw
    .filter(
      (item): item is Record<string, Json> =>
        typeof item === "object" && item !== null && !Array.isArray(item)
    )
    .map((item) => ({
      year: typeof item.year === "string" ? item.year : "2026",
      title: typeof item.title === "string" ? item.title : "Milestone",
      detail: typeof item.detail === "string" ? item.detail : "",
    }))

  return parsed.length > 0 ? parsed : DEFAULT_MILESTONES
}

export async function getAboutPageData(): Promise<AboutPagePayload> {
  const fallback: AboutPagePayload = {
    founderInfo:
      "Founded by local sports captains and turf organizers to make community tournaments accessible, transparent, and exhilarating across every neighborhood.",
    organizingTeam: DEFAULT_TEAM,
    milestones: DEFAULT_MILESTONES,
    contactEmail: "hello@rangeelastar.com",
    location: "Tirilbasa, Chaibasa",
    stats: {
      tournaments: 0,
      matches: 0,
      athletes: 0,
      posts: 0,
    },
  }

  const supabase = await createClient()
  if (!supabase) {
    return fallback
  }

  const [aboutRes, tournamentsCount, matchesCount, profilesCount, postsCount] =
    await Promise.all([
      supabase.from("site_about").select("*").limit(1).maybeSingle(),
      supabase.from("tournaments").select("id", { count: "exact", head: true }),
      supabase.from("matches").select("id", { count: "exact", head: true }),
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("posts").select("id", { count: "exact", head: true }),
    ])

  const row = aboutRes.data

  return {
    founderInfo: row?.founder_info || fallback.founderInfo,
    organizingTeam: parseTeamJson(row?.organizing_team_json),
    milestones: parseMilestonesJson(row?.milestones_json),
    contactEmail: row?.contact_email || fallback.contactEmail,
    location: row?.location || fallback.location,
    stats: {
      tournaments: tournamentsCount.count ?? 0,
      matches: matchesCount.count ?? 0,
      athletes: profilesCount.count ?? 0,
      posts: postsCount.count ?? 0,
    },
  }
}
