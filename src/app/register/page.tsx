import { Suspense } from "react"
import type { Metadata } from "next"
import { RegisterScreenContent } from "@/components/auth/register-screen-content"
import { PageHeaderSkeleton } from "@/components/shared/loading-skeletons"

export const metadata: Metadata = {
  title: "Register",
  description: "Create your Rangeela Star athlete profile and join tournaments.",
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-12">
          <PageHeaderSkeleton />
        </div>
      }
    >
      <RegisterScreenContent />
    </Suspense>
  )
}
