import { Suspense } from "react"
import { HeroBanner } from "@/components/home/hero-banner"
import { HomeExperience } from "@/components/home/home-experience"
import {
  FeedListSkeleton,
  TournamentGridSkeleton,
} from "@/components/shared/loading-skeletons"
import { getHomePageData } from "@/lib/home-data"

function HomeContentSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <TournamentGridSkeleton count={3} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <FeedListSkeleton rows={3} />
        </div>
        <div className="lg:col-span-4">
          <FeedListSkeleton rows={3} />
        </div>
      </div>
    </div>
  )
}

async function HomeDataLoader() {
  const data = await getHomePageData()
  return <HomeExperience data={data} />
}

export default function HomePage() {
  return (
    <div className="pb-6">
      <HeroBanner />
      <Suspense fallback={<HomeContentSkeleton />}>
        <HomeDataLoader />
      </Suspense>
    </div>
  )
}
