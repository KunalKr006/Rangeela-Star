import {
  PageHeaderSkeleton,
  TournamentGridSkeleton,
} from "@/components/shared/loading-skeletons"

export default function TournamentsLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeaderSkeleton />
      <TournamentGridSkeleton count={6} />
    </div>
  )
}
