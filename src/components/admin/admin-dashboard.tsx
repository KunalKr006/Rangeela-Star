"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import {
  Flag,
  HardDrive,
  Info,
  LayoutDashboard,
  Megaphone,
  Menu,
  Radio,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  UserCog,
  Users,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  AnnouncementsManager,
  TeamsManager,
  TournamentsManager,
} from "@/components/admin/admin-crud-managers"
import {
  FeaturedPostsManager,
  MatchesManager,
  ReportedPostsManager,
  UsersRolesManager,
} from "@/components/admin/admin-community-managers"
import {
  MediaCleanupManager,
  SiteAboutManager,
} from "@/components/admin/admin-site-managers"
import { ErrorBanner } from "@/components/shared/error-banner"
import { useLanguage } from "@/components/i18n/language-provider"
import type { AdminDashboardPayload } from "@/lib/admin-types"
import { cn } from "cn"

type AdminSectionId =
  | "overview"
  | "tournaments"
  | "matches"
  | "teams"
  | "announcements"
  | "featured"
  | "reports"
  | "media"
  | "about"
  | "users"

export function AdminDashboard({ data }: { data: AdminDashboardPayload }) {
  const { t } = useLanguage()
  const [activeSection, setActiveSection] =
    useState<AdminSectionId>("overview")
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const [profiles, setProfiles] = useState(data.profiles)
  const [tournaments, setTournaments] = useState(data.tournaments)
  const [teams, setTeams] = useState(data.teams)
  const [matches, setMatches] = useState(data.matches)
  const [announcements, setAnnouncements] = useState(data.announcements)
  const [posts, setPosts] = useState(data.posts)
  const [reports, setReports] = useState(data.reports)

  const pendingReportsCount = reports.filter(
    (r) => r.status === "pending"
  ).length
  const liveMatchesCount = matches.filter((m) => m.status === "live").length
  const activeTournamentsCount = tournaments.filter(
    (t) => t.status === "upcoming" || t.status === "ongoing"
  ).length

  const navItems: Array<{
    id: AdminSectionId
    label: string
    icon: typeof LayoutDashboard
    badge?: number
    badgeVariant?: "live" | "alert" | "highlight"
  }> = [
    { id: "overview", label: t.admin.navOverview, icon: LayoutDashboard },
    {
      id: "tournaments",
      label: t.admin.navTournaments,
      icon: Trophy,
      badge: tournaments.length,
      badgeVariant: "highlight",
    },
    {
      id: "matches",
      label: t.admin.navMatches,
      icon: Swords,
      badge: liveMatchesCount > 0 ? liveMatchesCount : undefined,
      badgeVariant: "live",
    },
    { id: "teams", label: t.admin.navTeams, icon: Users },
    { id: "announcements", label: t.admin.navAnnouncements, icon: Megaphone },
    { id: "featured", label: t.admin.navFeatured, icon: Sparkles },
    {
      id: "reports",
      label: t.admin.navReports,
      icon: Flag,
      badge: pendingReportsCount > 0 ? pendingReportsCount : undefined,
      badgeVariant: "alert",
    },
    { id: "media", label: t.admin.navMedia, icon: HardDrive },
    { id: "about", label: t.admin.navAbout, icon: Info },
    { id: "users", label: t.admin.navUsers, icon: UserCog },
  ]

  const renderNavLinks = (onAfterSelect?: () => void) => (
    <nav aria-label="Admin sections" className="space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon
        const active = activeSection === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveSection(item.id)
              onAfterSelect?.()
            }}
            className={cn(
              "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-foreground/80 hover:bg-highlight/60 hover:text-foreground"
            )}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="size-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {item.badge !== undefined && (
              <Badge
                variant={item.badgeVariant ?? "secondary"}
                className="px-1.5 text-[10px]"
              >
                {item.badge}
              </Badge>
            )}
          </button>
        )
      })}
    </nav>
  )

  const statCards = [
    {
      label: t.admin.statUsers,
      value: profiles.length,
      icon: Users,
      accent: "bg-highlight text-foreground border-primary/40",
      target: "users" as AdminSectionId,
    },
    {
      label: t.admin.statActiveTournaments,
      value: activeTournamentsCount,
      icon: Trophy,
      accent: "bg-status-open-bg text-status-open-foreground border-status-open/30",
      target: "tournaments" as AdminSectionId,
    },
    {
      label: t.admin.statLiveMatches,
      value: liveMatchesCount,
      icon: Radio,
      accent: "bg-status-live-bg text-status-live-foreground border-status-live/30",
      target: "matches" as AdminSectionId,
    },
    {
      label: t.admin.statPendingReports,
      value: pendingReportsCount,
      icon: Flag,
      accent: "bg-status-award-bg text-status-award-foreground border-status-award/30",
      target: "reports" as AdminSectionId,
    },
  ]

  return (
    <div className="space-y-6 pb-16 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-gradient-to-r from-highlight/80 via-white to-surface p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <Badge variant="award" className="gap-1">
            <Shield className="size-3.5" />
            {t.admin.badge}
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t.admin.title}
          </h1>
        </div>

        {/* Mobile Drawer Trigger */}
        <div className="lg:hidden">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 bg-white">
                <Menu className="size-4" />
                {t.admin.mobileDrawerBtn}
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-white p-4">
              <SheetHeader className="px-1 pb-3 text-left">
                <SheetTitle className="text-base font-extrabold">
                  {t.admin.mobileDrawerTitle}
                </SheetTitle>
                <SheetDescription className="text-xs">
                  {t.admin.mobileDrawerDesc}
                </SheetDescription>
              </SheetHeader>
              {renderNavLinks(() => setMobileMenuOpen(false))}
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr] lg:items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden rounded-2xl border border-border bg-white p-3 shadow-xs lg:sticky lg:top-24 lg:block">
          {renderNavLinks()}
        </aside>

        {/* Main Panel */}
        <div className="min-w-0 space-y-6">
          {data.loadError && (
            <ErrorBanner
              variant="warning"
              title="Some admin tables could not be loaded"
              message={data.loadError}
            />
          )}
          {activeSection === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {statCards.map((stat, idx) => {
                  const Icon = stat.icon
                  return (
                    <motion.button
                      key={stat.label}
                      type="button"
                      onClick={() => setActiveSection(stat.target)}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.04 }}
                      className="text-left"
                    >
                      <Card className="h-full border-border bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary-hover hover:shadow-md">
                        <CardContent className="space-y-3 p-4">
                          <span
                            className={cn(
                              "inline-flex size-10 items-center justify-center rounded-xl border",
                              stat.accent
                            )}
                          >
                            <Icon className="size-5" />
                          </span>
                          <div>
                            <p className="text-2xl font-extrabold text-foreground">
                              {stat.value}
                            </p>
                            <p className="text-xs font-semibold text-muted-foreground">
                              {stat.label}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.button>
                  )
                })}
              </div>

              <ReportedPostsManager
                reports={reports}
                setReports={setReports}
                onPostDeleted={(postId) =>
                  setPosts((prev) => prev.filter((p) => p.id !== postId))
                }
              />

              <UsersRolesManager
                profiles={profiles}
                setProfiles={setProfiles}
                currentAdminId={data.currentAdminId}
              />
            </div>
          )}

          {activeSection === "tournaments" && (
            <TournamentsManager
              tournaments={tournaments}
              setTournaments={setTournaments}
              adminUserId={data.currentAdminId}
            />
          )}

          {activeSection === "matches" && (
            <MatchesManager
              matches={matches}
              setMatches={setMatches}
              tournaments={tournaments}
              teamsByTournament={data.teamsByTournament}
            />
          )}

          {activeSection === "teams" && (
            <TeamsManager
              teams={teams}
              setTeams={setTeams}
              tournaments={tournaments}
            />
          )}

          {activeSection === "announcements" && (
            <AnnouncementsManager
              announcements={announcements}
              setAnnouncements={setAnnouncements}
              tournaments={tournaments}
            />
          )}

          {activeSection === "featured" && (
            <FeaturedPostsManager posts={posts} setPosts={setPosts} />
          )}

          {activeSection === "reports" && (
            <ReportedPostsManager
              reports={reports}
              setReports={setReports}
              onPostDeleted={(postId) =>
                setPosts((prev) => prev.filter((p) => p.id !== postId))
              }
            />
          )}

          {activeSection === "media" && <MediaCleanupManager />}

          {activeSection === "about" && (
            <SiteAboutManager siteAbout={data.siteAbout} />
          )}

          {activeSection === "users" && (
            <UsersRolesManager
              profiles={profiles}
              setProfiles={setProfiles}
              currentAdminId={data.currentAdminId}
            />
          )}
        </div>
      </div>

      {/* Mobile Bottom Quick Navigation Bar */}
      <nav
        aria-label="Mobile admin quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border bg-white/95 px-2 py-2 backdrop-blur-md lg:hidden"
      >
        {[
          { id: "overview" as const, label: t.admin.navOverview, icon: LayoutDashboard },
          { id: "tournaments" as const, label: t.admin.navTournaments, icon: Trophy },
          { id: "matches" as const, label: t.admin.navMatches, icon: Swords },
          { id: "reports" as const, label: t.admin.navReports, icon: Flag },
          { id: "users" as const, label: t.admin.navUsers, icon: UserCog },
        ].map((tab) => {
          const Icon = tab.icon
          const active = activeSection === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-bold",
                active
                  ? "bg-highlight text-foreground"
                  : "text-muted-foreground"
              )}
            >
              <Icon className="size-4" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
