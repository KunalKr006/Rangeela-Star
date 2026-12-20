import { Suspense } from "react"
import type { Metadata } from "next"
import { ProfileView } from "@/components/profile/profile-view"
import { ProfileHeaderSkeleton } from "@/components/shared/loading-skeletons"
import { getOwnProfilePageData } from "@/lib/profile-data"

export const metadata: Metadata = {
  title: "Admin Profile",
  description:
    "Manage your Rangeela Star admin profile, media uploads, and account settings.",
  robots: { index: false, follow: false },
}

async function ProtectedProfileLoader() {
  const data = await getOwnProfilePageData()
  return <ProfileView data={data} />
}

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<ProfileHeaderSkeleton />}>
        <ProtectedProfileLoader />
      </Suspense>
    </div>
  )
}
