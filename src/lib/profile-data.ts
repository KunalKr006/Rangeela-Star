import { redirect } from "next/navigation"
import type { SupabaseClient } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"
import { SAMPLE_POSTS } from "@/lib/home-data"
import type { HomePostAuthor, HomePostItem } from "@/lib/home-types"
import type { ProfilePagePayload } from "@/lib/profile-types"
import type { Database, PostRow, ProfileRow } from "@/types/database"

async function hydratePostsForProfile(
  supabase: SupabaseClient<Database>,
  postRows: PostRow[]
): Promise<HomePostItem[]> {
  if (postRows.length === 0) return []

  const tournamentIds = Array.from(
    new Set(
      postRows
        .map((p) => p.tournament_id)
        .filter((id): id is string => Boolean(id))
    )
  )
  const profileIds = Array.from(new Set(postRows.map((p) => p.user_id)))

  const [tournamentsRes, profilesRes] = await Promise.all([
    tournamentIds.length > 0
      ? supabase.from("tournaments").select("id, name").in("id", tournamentIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name: string }> }),
    profileIds.length > 0
      ? supabase
          .from("profiles")
          .select("id, full_name, username, avatar_url, role")
          .in("id", profileIds)
      : Promise.resolve({ data: [] }),
  ])

  const profileMap = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p])
  )
  const tournamentMap = new Map(
    (tournamentsRes.data ?? []).map((t) => [t.id, t.name])
  )

  const toAuthor = (uid: string): HomePostAuthor => {
    const prof = profileMap.get(uid)
    return {
      id: uid,
      fullName: prof?.full_name || prof?.username || "Rangeela Star Admin",
      username: prof?.username ?? null,
      avatarUrl: prof?.avatar_url ?? null,
      role: prof?.role ?? "admin",
    }
  }

  return postRows.map((post) => ({
    id: post.id,
    content: post.content,
    mediaUrl: post.media_url,
    mediaType: post.media_type,
    isFeatured: post.is_featured,
    createdAt: post.created_at,
    tournamentId: post.tournament_id,
    tournamentName: post.tournament_id
      ? tournamentMap.get(post.tournament_id) ?? null
      : null,
    author: toAuthor(post.user_id),
    isSample: false,
  }))
}

async function buildProfilePayload(
  supabase: SupabaseClient<Database>,
  profile: ProfileRow,
  viewerUserId: string | null,
  viewerEmail: string | null
): Promise<ProfilePagePayload> {
  const isOwnProfile = viewerUserId === profile.id

  const authoredPostsRes = await supabase
    .from("posts")
    .select("*")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(30)

  const posts = await hydratePostsForProfile(
    supabase,
    authoredPostsRes.data ?? []
  )

  return {
    profile,
    userEmail: isOwnProfile ? viewerEmail : null,
    isOwnProfile,
    posts,
    photos: posts.filter((p) => p.mediaType === "photo" && Boolean(p.mediaUrl)),
    videos: posts.filter((p) => p.mediaType === "video" && Boolean(p.mediaUrl)),
  }
}

export async function getOwnProfilePageData(): Promise<ProfilePagePayload> {
  const supabase = await createClient()
  if (!supabase) {
    redirect("/login?next=/profile")
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login?next=/profile")
  }

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle()

  if (profileRow?.role !== "admin") {
    redirect("/login?error=admin_only")
  }

  return buildProfilePayload(supabase, profileRow, user.id, user.email ?? null)
}

export async function getProfileByUsernameData(
  username: string
): Promise<ProfilePagePayload | null> {
  const cleanUsername = decodeURIComponent(username).trim().replace(/^@/, "")
  if (!cleanUsername) return null

  const supabase = await createClient()
  if (supabase) {
    const [authRes, profileRes] = await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("profiles")
        .select("*")
        .ilike("username", cleanUsername)
        .maybeSingle(),
    ])

    if (profileRes.data) {
      return buildProfilePayload(
        supabase,
        profileRes.data,
        authRes.data.user?.id ?? null,
        authRes.data.user?.email ?? null
      )
    }
  }

  // Fallback for sample community authors when not yet backed by DB rows
  const sampleAuthorPost = SAMPLE_POSTS.find(
    (p) => p.author.username?.toLowerCase() === cleanUsername.toLowerCase()
  )
  if (!sampleAuthorPost) {
    return null
  }

  const authorPosts = SAMPLE_POSTS.filter(
    (p) => p.author.username?.toLowerCase() === cleanUsername.toLowerCase()
  )
  const sampleProfile: ProfileRow = {
    id: sampleAuthorPost.author.id,
    full_name: sampleAuthorPost.author.fullName,
    username: sampleAuthorPost.author.username,
    avatar_url: sampleAuthorPost.author.avatarUrl,
    cover_url: "/images/hero-arena.svg",
    bio: "Grassroots athlete & Rangeela Star community regular.",
    location: "Tirilbasa, Chaibasa",
    role: sampleAuthorPost.author.role,
    created_at: sampleAuthorPost.createdAt,
    updated_at: sampleAuthorPost.createdAt,
  }

  return {
    profile: sampleProfile,
    userEmail: null,
    isOwnProfile: false,
    posts: authorPosts,
    photos: authorPosts.filter((p) => p.mediaType === "photo" && Boolean(p.mediaUrl)),
    videos: authorPosts.filter((p) => p.mediaType === "video" && Boolean(p.mediaUrl)),
  }
}
