import { Suspense } from "react"
import type { Metadata } from "next"
import { TournamentsDirectory } from "@/components/tournaments/tournaments-directory"
import { TournamentsPageHeader } from "@/components/tournaments/tournaments-page-header"
import { TournamentGridSkeleton } from "@/components/shared/loading-skeletons"
import { getTournamentsPageData } from "@/lib/tournament-data"

export const metadata: Metadata = {
  title: "Tournaments",
  description:
    "Explore upcoming, ongoing, and completed tournaments, live fixtures, and match results on Rangeela Star.",
}

async function TournamentsDataLoader() {
  const data = await getTournamentsPageData()
  return <TournamentsDirectory data={data} />
}

export default function TournamentsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <TournamentsPageHeader />

      <Suspense fallback={<TournamentGridSkeleton count={6} />}>
        <TournamentsDataLoader />
      </Suspense>
    </div>
  )
}
