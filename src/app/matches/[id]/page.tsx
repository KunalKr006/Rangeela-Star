import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ErrorBanner } from "@/components/shared/error-banner"
import {
  FeedListSkeleton,
  PageHeaderSkeleton,
} from "@/components/shared/loading-skeletons"
import { MatchDetailView } from "@/components/matches/match-detail-view"
import { getMatchDetailPageData } from "@/lib/tournament-data"

export const metadata: Metadata = {
  title: "Match Details",
  description:
    "Live score, goalscorers timeline, Man of the Match award, announcements, and match media gallery.",
}

async function MatchDetailsLoader({ id }: { id: string }) {
  const detail = await getMatchDetailPageData(id)

  if (!detail) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          variant="warning"
          title="Match not found"
          message="We could not locate this match fixture. Browse upcoming brackets or recent results."
        />
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link href="/tournaments">
            <ArrowLeft className="size-4" />
            Back to Tournaments
          </Link>
        </Button>
      </div>
    )
  }

  return <MatchDetailView data={detail} />
}

export default async function MatchDetailPage({
  params,
}: PageProps<"/matches/[id]">) {
  const { id } = await params
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="space-y-6">
            <PageHeaderSkeleton />
            <FeedListSkeleton rows={4} />
          </div>
        }
      >
        <MatchDetailsLoader id={id} />
      </Suspense>
    </div>
  )
}
