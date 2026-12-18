"use client"

import { useEffect } from "react"
import { ErrorBanner, getErrorMessage } from "@/components/shared/error-banner"

export default function RootSegmentError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const message = getErrorMessage(
    error,
    "An unexpected issue interrupted loading this view. Please try again."
  )

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <ErrorBanner
        title="Something went wrong on Rangeela Star"
        message={message}
        variant="error"
        onRetry={() => retry()}
      />
    </div>
  )
}
