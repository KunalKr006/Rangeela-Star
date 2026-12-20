"use client"

import { useLayoutEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Calendar, MapPin, Search, Trophy } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { NAV_ITEMS } from "@/lib/navigation"
import { SAMPLE_TOURNAMENTS, type TournamentStatus } from "@/lib/sample-data"
import { NavIcon } from "@/components/layout/nav-icon"
import { useLanguage } from "@/components/i18n/language-provider"
import { useAuth } from "@/components/auth/auth-provider"

interface SearchModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const QUICK_FILTERS = ["Football", "Tournaments", "Tirilbasa"]

function getStatusBadgeVariant(status: TournamentStatus) {
  switch (status) {
    case "LIVE":
      return "live"
    case "Open":
      return "open"
    case "Completed":
      return "completed"
  }
}

export function SearchModal({ open, onOpenChange }: SearchModalProps) {
  const router = useRouter()
  const { t } = useLanguage()
  const { user, profile } = useAuth()
  const isAdmin = Boolean(user && profile?.role === "admin")
  const visibleNavItems = useMemo(
    () =>
      isAdmin ? NAV_ITEMS : NAV_ITEMS.filter((item) => item.href !== "/profile"),
    [isAdmin]
  )
  const [query, setQuery] = useState("")

  const getStatusLabel = (status: TournamentStatus) => {
    switch (status) {
      case "LIVE":
        return t.status.live
      case "Open":
        return t.status.open
      case "Completed":
        return t.status.completed
    }
  }

  const getNavMeta = (href: string, label: string, description: string) => {
    switch (href) {
      case "/":
        return { label: t.nav.home, desc: t.search.navHomeDesc }
      case "/tournaments":
        return { label: t.nav.tournaments, desc: t.search.navTournamentsDesc }
      case "/about":
        return { label: t.nav.about, desc: t.search.navAboutDesc }
      case "/profile":
        return { label: t.nav.profile, desc: t.search.navProfileDesc }
      default:
        return { label, desc: description }
    }
  }

  useLayoutEffect(() => {
    return () => {
      onOpenChange(false)
    }
  }, [onOpenChange])

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery("")
    }
    onOpenChange(nextOpen)
  }

  const normalizedQuery = query.trim().toLowerCase()

  const matchingTournaments = useMemo(() => {
    if (!normalizedQuery) {
      return SAMPLE_TOURNAMENTS.slice(0, 4)
    }
    return SAMPLE_TOURNAMENTS.filter((item) =>
      [item.title, item.sport, item.city, item.venue, item.status]
        .join(" ")
        .toLowerCase()
        .includes(normalizedQuery)
    )
  }, [normalizedQuery])

  const matchingPages = useMemo(() => {
    if (!normalizedQuery) {
      return visibleNavItems
    }
    return visibleNavItems.filter((item) =>
      `${item.label} ${item.description}`
        .toLowerCase()
        .includes(normalizedQuery)
    )
  }, [normalizedQuery, visibleNavItems])

  const handleNavigate = (href: string) => {
    handleDialogOpenChange(false)
    router.push(href)
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="gap-0 overflow-hidden border-border bg-white p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-border bg-surface px-4 pt-4 pb-3">
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Search className="size-4" />
            </span>
            {t.search.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.search.description}
          </DialogDescription>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.search.inputPlaceholder}
              aria-label={t.nav.searchLabel}
              className="h-10 border-border bg-white pl-9 text-sm focus-visible:border-primary-hover focus-visible:ring-primary/40"
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_FILTERS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setQuery(tag)}
                className="rounded-full border border-border bg-white px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-primary-hover hover:bg-highlight"
              >
                {tag}
              </button>
            ))}
          </div>
        </DialogHeader>

        <div className="max-h-80 space-y-4 overflow-y-auto p-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {t.search.tournamentsHeading} ({matchingTournaments.length})
            </p>
            {matchingTournaments.length > 0 ? (
              <div className="space-y-2">
                {matchingTournaments.map((tournament) => (
                  <button
                    key={tournament.id}
                    type="button"
                    onClick={() =>
                      handleNavigate(
                        `/tournaments?sport=${tournament.sport.toLowerCase()}`
                      )
                    }
                    className="group flex w-full items-start justify-between gap-3 rounded-xl border border-border bg-white p-3 text-left transition-colors hover:border-primary-hover hover:bg-highlight/50"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={getStatusBadgeVariant(tournament.status)}>
                          {getStatusLabel(tournament.status)}
                        </Badge>
                        <Badge variant="outline" className="bg-surface">
                          {tournament.sport}
                        </Badge>
                      </div>
                      <p className="truncate text-sm font-semibold text-foreground">
                        {tournament.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3" />
                          {tournament.city}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="size-3" />
                          {tournament.dateLabel}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-surface p-4 text-center">
                <Trophy className="mx-auto mb-1.5 size-5 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">
                  {t.search.noResults}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t.search.noResultsHint}
                </p>
              </div>
            )}
          </div>

          {matchingPages.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {t.search.quickNavigation}
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {matchingPages.map((item) => {
                  const meta = getNavMeta(item.href, item.label, item.description)
                  return (
                  <Button
                    key={item.href}
                    type="button"
                    variant="ghost"
                    onClick={() => handleNavigate(item.href)}
                    className="h-auto justify-start gap-2.5 rounded-xl border border-border/70 bg-surface/60 px-3 py-2 text-left hover:border-primary-hover hover:bg-highlight"
                  >
                    <NavIcon name={item.icon} className="size-4 text-foreground" />
                    <span className="flex flex-col items-start">
                      <span className="text-xs font-semibold text-foreground">
                        {meta.label}
                      </span>
                      <span className="line-clamp-1 text-[11px] font-normal text-muted-foreground">
                        {meta.desc}
                      </span>
                    </span>
                  </Button>
                )})}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
