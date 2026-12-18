"use client"

import { useLayoutEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LogIn, LogOut, Menu, Search, Shield, Sparkles, UserPlus } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { BrandLogo } from "@/components/shared/brand-logo"
import { NavIcon } from "@/components/layout/nav-icon"
import { LanguageToggle } from "@/components/i18n/language-toggle"
import { useLanguage } from "@/components/i18n/language-provider"
import { useAuth } from "@/components/auth/auth-provider"
import { NAV_ITEMS } from "@/lib/navigation"
import { getDisplayInitials, getDisplayName } from "@/lib/user-display"
import { cn } from "cn"

interface MobileNavDrawerProps {
  onOpenSearch: () => void
}

export function MobileNavDrawer({ onOpenSearch }: MobileNavDrawerProps) {
  const pathname = usePathname()
  const { user, profile, openAuthModal, openLogoutDialog } = useAuth()
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)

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

  useLayoutEffect(() => {
    return () => {
      setOpen(false)
    }
  }, [])

  const isRouteActive = (href: string) => {
    if (href === "/") {
      return pathname === "/"
    }
    return pathname.startsWith(href)
  }

  const displayName = getDisplayName(
    profile?.full_name,
    user?.email,
    "Rangeela Athlete"
  )
  const initials = getDisplayInitials(profile?.full_name, user?.email)

  return (
    <div className="md:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Open navigation menu"
            className="size-9 border-border bg-white text-foreground hover:border-primary-hover hover:bg-highlight"
          >
            <Menu className="size-5" />
          </Button>
        </SheetTrigger>

        <SheetContent
          side="left"
          className="flex w-[86vw] max-w-xs flex-col border-r border-border bg-white p-0"
        >
          <SheetHeader className="border-b border-border bg-surface px-4 py-4 text-left">
            <SheetTitle asChild>
              <div>
                <BrandLogo showTagline onClick={() => setOpen(false)} />
              </div>
            </SheetTitle>
            <SheetDescription className="sr-only">
              Mobile navigation drawer for Rangeela Star
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-2">
              <span className="text-xs font-semibold text-muted-foreground">
                {t.nav.switchLanguage}
              </span>
              <LanguageToggle />
            </div>

            {user ? (
              <div className="rounded-2xl border border-primary/40 bg-highlight/70 p-3.5">
                <div className="flex items-center gap-3">
                  <Avatar size="lg" className="ring-2 ring-primary">
                    {profile?.avatar_url && (
                      <AvatarImage src={profile.avatar_url} alt={displayName} />
                    )}
                    <AvatarFallback className="bg-primary font-bold text-primary-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-foreground">
                        {displayName}
                      </p>
                      <Badge variant="award" className="px-1.5 text-[10px] capitalize">
                        {t.roles[profile?.role ?? "user"]}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {profile?.username ? `@${profile.username}` : user.email}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-3.5">
                <p className="text-xs font-semibold text-foreground">
                  {t.nav.drawerSignInHint}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1.5 bg-white"
                    onClick={() => {
                      setOpen(false)
                      openAuthModal("login", "/profile")
                    }}
                  >
                    <LogIn className="size-3.5" />
                    {t.nav.signIn}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => {
                      setOpen(false)
                      openAuthModal("register", "/profile")
                    }}
                  >
                    <UserPlus className="size-3.5" />
                    {t.nav.register}
                  </Button>
                </div>
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false)
                onOpenSearch()
              }}
              className="h-10 w-full justify-start gap-2.5 border-border bg-surface text-muted-foreground hover:border-primary-hover hover:bg-highlight hover:text-foreground"
            >
              <Search className="size-4" />
              <span>{t.nav.searchPlaceholder}</span>
            </Button>

            <nav aria-label="Mobile Navigation" className="space-y-1.5">
              <p className="px-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {t.nav.explorePlatform}
              </p>
              {NAV_ITEMS.map((item) => {
                const active = isRouteActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                      active
                        ? "bg-highlight text-foreground ring-1 ring-primary"
                        : "text-foreground/80 hover:bg-surface hover:text-foreground"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex size-8 items-center justify-center rounded-lg",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "bg-surface text-muted-foreground"
                        )}
                      >
                        <NavIcon name={item.icon} className="size-4" />
                      </span>
                      <span>{getNavLabel(item.href, item.label)}</span>
                    </span>
                    {active && (
                      <span className="size-2 rounded-full bg-primary-hover" />
                    )}
                  </Link>
                )
              })}

              {profile?.role === "admin" && (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  aria-current={isRouteActive("/admin") ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                    isRouteActive("/admin")
                      ? "bg-highlight text-foreground ring-1 ring-primary"
                      : "text-foreground/80 hover:bg-surface hover:text-foreground"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-status-award-bg text-status-award-foreground">
                      <Shield className="size-4" />
                    </span>
                    <span>{t.nav.adminPortal}</span>
                  </span>
                </Link>
              )}
            </nav>
          </div>

          <SheetFooter className="gap-2 border-t border-border bg-surface p-4">
            <Button asChild size="lg" className="w-full gap-2">
              <Link href="/tournaments" onClick={() => setOpen(false)}>
                <Sparkles className="size-4" />
                {t.nav.joinTournament}
              </Link>
            </Button>
            {user && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full gap-1.5 border-status-live/30 bg-white text-status-live hover:bg-status-live-bg"
                onClick={() => {
                  setOpen(false)
                  openLogoutDialog()
                }}
              >
                <LogOut className="size-3.5" />
                {t.nav.signOut}
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
