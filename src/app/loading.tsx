import {
  PageHeaderSkeleton,
  TournamentGridSkeleton,
} from "@/components/shared/loading-skeletons"

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <PageHeaderSkeleton />
      <TournamentGridSkeleton count={6} />
    </div>
  )
}
