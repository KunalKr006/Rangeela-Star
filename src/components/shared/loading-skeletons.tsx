import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "cn"

export function TournamentCardSkeleton({ className }: { className?: string }) {
  return (
    <Card
      aria-hidden="true"
      className={cn("overflow-hidden border-border bg-white shadow-xs", className)}
    >
      <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
        <Skeleton className="h-5 w-20 rounded-full bg-highlight/80" />
        <Skeleton className="h-5 w-16 rounded-full bg-gray-200" />
      </div>
      <CardHeader className="gap-2 pt-4">
        <Skeleton className="h-5 w-4/5 bg-gray-200" />
        <Skeleton className="h-4 w-3/5 bg-gray-100" />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <Skeleton className="size-4 rounded-full bg-gray-200" />
          <Skeleton className="h-3.5 w-2/3 bg-gray-100" />
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between">
            <Skeleton className="h-3 w-20 bg-gray-100" />
            <Skeleton className="h-3 w-12 bg-gray-200" />
          </div>
          <Skeleton className="h-2 w-full rounded-full bg-gray-100" />
        </div>
      </CardContent>
      <CardFooter className="flex items-center justify-between border-t border-border bg-surface/80 px-4 py-3">
        <Skeleton className="h-4 w-24 bg-gray-200" />
        <Skeleton className="h-8 w-24 rounded-lg bg-highlight" />
      </CardFooter>
    </Card>
  )
}

export function TournamentGridSkeleton({
  count = 6,
  className,
}: {
  count?: number
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Loading tournaments"
      className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}
    >
      {Array.from({ length: count }).map((_, index) => (
        <TournamentCardSkeleton key={index} />
      ))}
      <span className="sr-only">Loading tournaments...</span>
    </div>
  )
}

export function PageHeaderSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "space-y-3 rounded-2xl border border-border bg-surface p-5 sm:p-6",
        className
      )}
    >
      <Skeleton className="h-5 w-28 rounded-full bg-highlight" />
      <Skeleton className="h-8 w-3/4 max-w-md bg-gray-200" />
      <Skeleton className="h-4 w-full max-w-xl bg-gray-100" />
    </div>
  )
}

export function ProfileHeaderSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading profile"
      className={cn(
        "rounded-2xl border border-border bg-white p-5 shadow-xs sm:p-6",
        className
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 rounded-full bg-highlight" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-40 bg-gray-200" />
            <Skeleton className="h-4 w-28 bg-gray-100" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-14 w-20 rounded-xl bg-surface" />
          <Skeleton className="h-14 w-20 rounded-xl bg-surface" />
          <Skeleton className="h-14 w-20 rounded-xl bg-surface" />
        </div>
      </div>
      <span className="sr-only">Loading profile...</span>
    </div>
  )
}

export function FeedListSkeleton({
  rows = 3,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div role="status" aria-label="Loading items" className={cn("space-y-3", className)}>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-white p-4"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-xl bg-highlight" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-44 bg-gray-200" />
              <Skeleton className="h-3 w-28 bg-gray-100" />
            </div>
          </div>
          <Skeleton className="h-7 w-16 rounded-full bg-gray-100" />
        </div>
      ))}
      <span className="sr-only">Loading list...</span>
    </div>
  )
}
