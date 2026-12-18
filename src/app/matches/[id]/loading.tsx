import {
  FeedListSkeleton,
  PageHeaderSkeleton,
} from "@/components/shared/loading-skeletons"

export default function MatchDetailLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <PageHeaderSkeleton />
      <FeedListSkeleton rows={3} />
    </div>
  )
}
