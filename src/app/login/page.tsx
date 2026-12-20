import { Suspense } from "react"
import type { Metadata } from "next"
import { LoginScreenContent } from "@/components/auth/login-screen-content"
import { PageHeaderSkeleton } from "@/components/shared/loading-skeletons"

export const metadata: Metadata = {
  title: "Admin Sign In",
  description: "Authorized admin sign-in portal for Rangeela Star.",
  robots: { index: false, follow: false },
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-12">
          <PageHeaderSkeleton />
        </div>
      }
    >
      <LoginScreenContent />
    </Suspense>
  )
}
