import { Suspense } from "react"
import type { Metadata } from "next"
import { LoginScreenContent } from "@/components/auth/login-screen-content"
import { PageHeaderSkeleton } from "@/components/shared/loading-skeletons"

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Rangeela Star sports community account.",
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
