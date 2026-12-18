import { redirect } from "next/navigation"
import type { SupabaseClient } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"
import { SAMPLE_POSTS } from "@/lib/home-data"
import type { HomePostAuthor, HomePostItem } from "@/lib/home-types"
import type {
  ProfileCommentActivityItem,
  ProfilePagePayload,
} from "@/lib/profile-types"
import type { Database, PostRow, ProfileRow } from "@/types/database"

async function hydratePostsForProfile(
  supabase: SupabaseClient<Database>,
  postRows: PostRow[],
  viewerUserId: string | null
): Promise<HomePostItem[]> {
  if (postRows.length === 0) return []

  const postIds = postRows.map((p) => p.id)
  const tournamentIds = Array.from(
    new Set(
      postRows
        .map((p) => p.tournament_id)
        .filter((id): id is string => Boolean(id))
    )
  )

  const [likesRes, commentsRes, tournamentsRes] = await Promise.all([
    supabase.from("post_likes").select("*").in("post_id", postIds),
    supabase
      .from("post_comments")
      .select("*")
      .in("post_id", postIds)
      .order("created_at", { ascending: true }),
    tournamentIds.length > 0
      ? supabase.from("tournaments").select("id, name").in("id", tournamentIds)
      : Promise.resolve({ data: [] as Array<{ id: string; name: string }> }),
  ])

  const allLikes = likesRes.data ?? []
  const allComments = commentsRes.data ?? []

  const profileIds = Array.from(
    new Set([
      ...postRows.map((p) => p.user_id),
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
    (profilesRes.data ?? []).map((p) => [p.id, p])
  )
  const tournamentMap = new Map(
    (tournamentsRes.data ?? []).map((t) => [t.id, t.name])
  )

  const toAuthor = (uid: string): HomePostAuthor => {
    const prof = profileMap.get(uid)
    return {
      id: uid,
      fullName: prof?.full_name || prof?.username || "Community Athlete",
      username: prof?.username ?? null,
      avatarUrl: prof?.avatar_url ?? null,
      role: prof?.role ?? "user",
    }
  }

  return postRows.map((post) => {
    const likes = allLikes.filter((l) => l.post_id === post.id)
    const comments = allComments
      .filter((c) => c.post_id === post.id)
      .map((c) => ({
        id: c.id,
        postId: c.post_id,
        content: c.content,
        createdAt: c.created_at,
        author: toAuthor(c.user_id),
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
        ? tournamentMap.get(post.tournament_id) ?? null
        : null,
      author: toAuthor(post.user_id),
      likeCount: likes.length,
      likedByMe: Boolean(
        viewerUserId && likes.some((l) => l.user_id === viewerUserId)
      ),
      comments,
      isSample: false,
    }
  })
}

async function buildProfilePayload(
  supabase: SupabaseClient<Database>,
  profile: ProfileRow,
  viewerUserId: string | null,
  viewerEmail: string | null
): Promise<ProfilePagePayload> {
  const isOwnProfile = viewerUserId === profile.id

  const [authoredPostsRes, likesRes, commentsRes] = await Promise.all([
    supabase
      .from("posts")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("post_likes")
      .select("post_id")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("post_comments")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ])

  const authoredRows = authoredPostsRes.data ?? []
  const likedPostIds = Array.from(
    new Set((likesRes.data ?? []).map((l) => l.post_id))
  )
  const userCommentRows = commentsRes.data ?? []
  const commentedPostIds = Array.from(
    new Set(userCommentRows.map((c) => c.post_id))
  )

  const [likedRowsRes, commentedPostsRes] = await Promise.all([
    likedPostIds.length > 0
      ? supabase
          .from("posts")
          .select("*")
          .in("id", likedPostIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as PostRow[] }),
    commentedPostIds.length > 0
      ? supabase
          .from("posts")
          .select("id, content, user_id")
          .in("id", commentedPostIds)
      : Promise.resolve({
          data: [] as Array<{ id: string; content: string; user_id: string }>,
        }),
  ])

  const [posts, likedPosts] = await Promise.all([
    hydratePostsForProfile(supabase, authoredRows, viewerUserId),
    hydratePostsForProfile(
      supabase,
      likedRowsRes.data ?? [],
      viewerUserId
    ),
  ])

  const commentedPosts = commentedPostsRes.data ?? []
  const postAuthorIds = Array.from(
    new Set(commentedPosts.map((p) => p.user_id))
  )
  const postAuthorsRes =
    postAuthorIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name, username")
          .in("id", postAuthorIds)
      : { data: [] }

  const postAuthorMap = new Map(
    (postAuthorsRes.data ?? []).map((a) => [
      a.id,
      a.full_name || a.username || "Athlete",
    ])
  )
  const commentedPostMap = new Map(commentedPosts.map((p) => [p.id, p]))

  const commentActivity: ProfileCommentActivityItem[] = userCommentRows.map(
    (comment) => {
      const parentPost = commentedPostMap.get(comment.post_id)
      return {
        id: comment.id,
        postId: comment.post_id,
        postExcerpt: parentPost?.content.slice(0, 110) ?? "Community post",
        postAuthorName: parentPost
          ? postAuthorMap.get(parentPost.user_id) ?? "Athlete"
          : "Athlete",
        content: comment.content,
        createdAt: comment.created_at,
      }
    }
  )

  return {
    profile,
    userEmail: isOwnProfile ? viewerEmail : null,
    isOwnProfile,
    posts,
    photos: posts.filter((p) => p.mediaType === "photo" && Boolean(p.mediaUrl)),
    videos: posts.filter((p) => p.mediaType === "video" && Boolean(p.mediaUrl)),
    likedPosts,
    commentActivity,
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

  const profile: ProfileRow = profileRow ?? {
    id: user.id,
    full_name:
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : null,
    username:
      typeof user.user_metadata?.username === "string"
        ? user.user_metadata.username
        : null,
    avatar_url: null,
    cover_url: null,
    bio: null,
    location: null,
    role: "user",
    created_at: user.created_at,
    updated_at: user.created_at,
  }

  return buildProfilePayload(supabase, profile, user.id, user.email ?? null)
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
    likedPosts: [],
    commentActivity: [],
  }
}
