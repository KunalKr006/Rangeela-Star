import { Suspense } from "react"
import type { Metadata } from "next"
import { AdminDashboard } from "@/components/admin/admin-dashboard"
import {
  FeedListSkeleton,
  PageHeaderSkeleton,
} from "@/components/shared/loading-skeletons"
import { getAdminDashboardData } from "@/lib/admin-data"

export const metadata: Metadata = {
  title: "Admin Portal",
  description:
    "Private admin dashboard for tournament governance, match scoring, moderation, R2 cleanup, and role assignments.",
}

async function ProtectedAdminLoader() {
  const data = await getAdminDashboardData()
  return <AdminDashboard data={data} />
}

export default function AdminPage() {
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
        <ProtectedAdminLoader />
      </Suspense>
    </div>
  )
}
