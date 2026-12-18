import { Suspense } from "react"
import Link from "next/link"
import type { Metadata } from "next"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ErrorBanner } from "@/components/shared/error-banner"
import { ProfileHeaderSkeleton } from "@/components/shared/loading-skeletons"
import { ProfileView } from "@/components/profile/profile-view"
import { getProfileByUsernameData } from "@/lib/profile-data"

export const metadata: Metadata = {
  title: "Athlete Profile",
  description:
    "Explore athlete posts, uploaded photos, highlight videos, and community activity on Rangeela Star.",
}

async function PublicProfileLoader({ username }: { username: string }) {
  const data = await getProfileByUsernameData(username)

  if (!data) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          variant="warning"
          title="Athlete profile not found"
          message={`No athlete profile matches @${decodeURIComponent(username)}.`}
        />
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>
        </Button>
      </div>
    )
  }

  return <ProfileView data={data} />
}

export default async function UsernameProfilePage({
  params,
}: PageProps<"/profile/[username]">) {
  const { username } = await params
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<ProfileHeaderSkeleton />}>
        <PublicProfileLoader username={username} />
      </Suspense>
    </div>
  )
}
