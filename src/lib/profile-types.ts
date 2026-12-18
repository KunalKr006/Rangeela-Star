import type { HomePostItem } from "@/lib/home-types"
import type { ProfileRow } from "@/types/database"

export interface ProfileCommentActivityItem {
  id: string
  postId: string
  postExcerpt: string
  postAuthorName: string
  content: string
  createdAt: string
}

export interface ProfilePagePayload {
  profile: ProfileRow
  userEmail: string | null
  isOwnProfile: boolean
  posts: HomePostItem[]
  photos: HomePostItem[]
  videos: HomePostItem[]
  likedPosts: HomePostItem[]
  commentActivity: ProfileCommentActivityItem[]
}
