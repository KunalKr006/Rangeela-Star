import { UpcomingTournamentsSection } from "@/components/home/upcoming-tournaments-section"
import { CommunityFeedSection } from "@/components/home/community-feed-section"
import {
  FeaturedPostsWidget,
  LatestAnnouncementsWidget,
  RecentMatchResultsWidget,
} from "@/components/home/sidebar-widgets"
import type { HomePageData } from "@/lib/home-types"

export function HomeExperience({ data }: { data: HomePageData }) {
  const hasSidebarContent =
    data.featuredPosts.length > 0 ||
    data.recentMatches.length > 0 ||
    data.announcements.length > 0

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <UpcomingTournamentsSection tournaments={data.tournaments} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className={hasSidebarContent ? "lg:col-span-8" : "lg:col-span-12"}>
          <CommunityFeedSection
            initialPosts={data.posts}
            tournaments={data.tournaments}
          />
        </div>

        {hasSidebarContent && (
          <aside
            aria-label="Match results, announcements, and featured highlights"
            className="space-y-6 lg:sticky lg:top-24 lg:col-span-4"
          >
            <FeaturedPostsWidget posts={data.featuredPosts} />
            <RecentMatchResultsWidget matches={data.recentMatches} />
            <LatestAnnouncementsWidget announcements={data.announcements} />
          </aside>
        )}
      </div>
    </div>
  )
}
