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
import { TournamentDetailView } from "@/components/tournaments/tournament-detail-view"
import { getTournamentDetailById } from "@/lib/tournament-data"

export const metadata: Metadata = {
  title: "Tournament Details",
  description:
    "View participating teams, fixtures, points table, knockout brackets, winners, and media gallery.",
}

async function TournamentDetailLoader({ id }: { id: string }) {
  const detail = await getTournamentDetailById(id)

  if (!detail) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          variant="warning"
          title="Tournament not found"
          message="We could not locate that tournament. Browse active tournaments instead."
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

  return <TournamentDetailView data={detail} />
}

export default async function TournamentDetailPage({
  params,
}: PageProps<"/tournaments/[id]">) {
  const { id } = await params
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="space-y-6">
            <PageHeaderSkeleton />
            <FeedListSkeleton rows={4} />
          </div>
        }
      >
        <TournamentDetailLoader id={id} />
      </Suspense>
    </div>
  )
}
