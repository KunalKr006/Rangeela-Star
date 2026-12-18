"use client"

import { useEffect } from "react"
import { ErrorBanner, getErrorMessage } from "@/components/shared/error-banner"

export default function TournamentsError({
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
    "We could not load tournament listings right now. Try refreshing the bracket feed."
  )

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <ErrorBanner
        title="Tournament feed unavailable"
        message={message}
        variant="error"
        onRetry={() => retry()}
      />
    </div>
  )
}
