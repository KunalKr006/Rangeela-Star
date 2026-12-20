"use client"

import { useEffect, useLayoutEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  ChevronDown,
  LogOut,
  Search,
  Shield,
  Sparkles,
  Trophy,
  User,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { BrandLogo } from "@/components/shared/brand-logo"
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer"
import { SearchModal } from "@/components/layout/search-modal"
import { NavIcon } from "@/components/layout/nav-icon"
import { LanguageToggle } from "@/components/i18n/language-toggle"
import { useLanguage } from "@/components/i18n/language-provider"
import { useAuth } from "@/components/auth/auth-provider"
import { NAV_ITEMS } from "@/lib/navigation"
import { getDisplayInitials, getDisplayName } from "@/lib/user-display"
import { cn } from "cn"

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, profile, openLogoutDialog } = useAuth()
  const { t } = useLanguage()
  const isAdmin = Boolean(user && profile?.role === "admin")
  const visibleNavItems = isAdmin
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => item.href !== "/profile")

  const getNavLabel = (href: string, fallback: string) => {
    switch (href) {
      case "/":
        return t.nav.home
      case "/tournaments":
        return t.nav.tournaments
      case "/about":
        return t.nav.about
      case "/profile":
        return t.nav.profile
      default:
        return fallback
    }
  }

  const [searchOpen, setSearchOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  useLayoutEffect(() => {
    return () => {
      setProfileOpen(false)
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const isRouteActive = (href: string) => {
    if (href === "/") {
      return pathname === "/"
    }
    return pathname.startsWith(href)
  }

  const displayName = getDisplayName(profile?.full_name, user?.email, "Athlete")
  const initials = getDisplayInitials(profile?.full_name, user?.email)

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border bg-white/95 backdrop-blur-md">
        {isAdmin ? (
          <div className="w-full bg-foreground text-white">
            <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-2 px-3 text-[11px] font-semibold sm:px-6 lg:px-8">
              <span className="inline-flex items-center gap-1.5 text-primary">
                <Shield className="size-3.5" />
                <span>Admin Control Mode</span>
              </span>
              <div className="flex items-center gap-3">
                <Link
                  href="/"
                  className="text-gray-200 transition-colors hover:text-primary"
                >
                  Public Site
                </Link>
                <Link
                  href="/admin"
                  className="text-primary transition-colors hover:underline"
                >
                  {t.nav.adminPortal}
                </Link>
                <button
                  type="button"
                  onClick={openLogoutDialog}
                  className="cursor-pointer text-gray-200 transition-colors hover:text-white"
                >
                  {t.nav.signOut}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-1 w-full bg-primary" aria-hidden="true" />
        )}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-3 sm:gap-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <MobileNavDrawer onOpenSearch={() => setSearchOpen(true)} />
            <BrandLogo />
          </div>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-1 rounded-full border border-border bg-surface p-1 md:flex"
          >
            {visibleNavItems.map((item) => {
              const active = isRouteActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-primary shadow-xs"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
                    <NavIcon name={item.icon} className="size-3.5" />
                    {getNavLabel(item.href, item.label)}
                  </span>
                </Link>
              )
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <LanguageToggle />

            <Button
              type="button"
              variant="outline"
              onClick={() => setSearchOpen(true)}
              aria-label={t.nav.searchLabel}
              className="hidden h-9 w-40 justify-between rounded-full border-border bg-surface px-3 text-xs font-medium text-muted-foreground hover:border-primary-hover hover:bg-highlight/60 hover:text-foreground xl:inline-flex xl:w-48"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="size-3.5 shrink-0" />
                <span className="truncate">{t.nav.searchPlaceholder}</span>
              </span>
              <kbd className="rounded border border-border bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                ⌘K
              </kbd>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setSearchOpen(true)}
              aria-label={t.nav.searchLabel}
              className="hidden size-9 rounded-full border-border bg-white text-foreground hover:border-primary-hover hover:bg-highlight sm:inline-flex xl:hidden"
            >
              <Search className="size-4" />
            </Button>

            {isAdmin && user && (
              <DropdownMenu open={profileOpen} onOpenChange={setProfileOpen}>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    aria-label={t.nav.profile}
                    className="h-9 gap-2 rounded-full border-border bg-white pr-2 pl-1 hover:border-primary-hover hover:bg-highlight/60"
                  >
                    <Avatar size="sm" className="size-7 ring-2 ring-primary">
                      {profile?.avatar_url && (
                        <AvatarImage src={profile.avatar_url} alt={displayName} />
                      )}
                      <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden text-xs font-semibold text-foreground lg:inline">
                      {displayName.split(" ")[0]}
                    </span>
                    <ChevronDown className="hidden size-3.5 text-muted-foreground sm:inline" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  className="w-60 rounded-2xl border-border bg-white p-1.5 shadow-lg"
                >
                  <DropdownMenuLabel className="rounded-xl bg-surface p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-foreground">
                        {displayName}
                      </p>
                      <Badge variant="award" className="px-1.5 text-[10px] capitalize">
                        {t.roles[profile?.role ?? "admin"]}
                      </Badge>
                    </div>
                    <p className="truncate text-xs font-normal text-muted-foreground">
                      {profile?.username ? `@${profile.username}` : user.email}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      onSelect={() => {
                        setProfileOpen(false)
                        router.push("/profile")
                      }}
                      className="cursor-pointer rounded-lg py-2 focus:bg-highlight"
                    >
                      <User className="size-4" />
                      {t.nav.profile}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        setProfileOpen(false)
                        router.push("/tournaments")
                      }}
                      className="cursor-pointer rounded-lg py-2 focus:bg-highlight"
                    >
                      <Trophy className="size-4" />
                      {t.nav.tournaments}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        setProfileOpen(false)
                        router.push("/admin")
                      }}
                      className="cursor-pointer rounded-lg py-2 focus:bg-highlight"
                    >
                      <Shield className="size-4 text-status-award" />
                      {t.nav.adminPortal}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        setProfileOpen(false)
                        router.push("/profile?tab=awards")
                      }}
                      className="cursor-pointer rounded-lg py-2 focus:bg-highlight"
                    >
                      <Sparkles className="size-4 text-status-award" />
                      {t.nav.awardsBadges}
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => {
                      setProfileOpen(false)
                      openLogoutDialog()
                    }}
                    className="cursor-pointer rounded-lg py-2"
                  >
                    <LogOut className="size-4" />
                    {t.nav.signOut}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>

      <SearchModal open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  )
}
