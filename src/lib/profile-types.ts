import type { HomePostItem } from "@/lib/home-types"
import type { ProfileRow } from "@/types/database"

export interface ProfilePagePayload {
  profile: ProfileRow
  userEmail: string | null
  isOwnProfile: boolean
  posts: HomePostItem[]
  photos: HomePostItem[]
  videos: HomePostItem[]
}
