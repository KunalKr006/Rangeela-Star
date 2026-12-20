"use client"

import Link from "next/link"
import { Mail, MapPin, Phone, Trophy } from "lucide-react"
import { BrandLogo } from "@/components/shared/brand-logo"
import { SocialIcon } from "@/components/shared/social-icon"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/components/i18n/language-provider"
import { useAuth } from "@/components/auth/auth-provider"
import {
  CONTACT_INFO,
  FOOTER_SPORT_LINKS,
  NAV_ITEMS,
  SOCIAL_LINKS,
} from "@/lib/navigation"

export function Footer() {
  const { t } = useLanguage()
  const { user, profile } = useAuth()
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

  const getSportLabel = (label: string) => {
    const lower = label.toLowerCase()
    if (lower.includes("football")) return t.sports.football
    return label
  }

  return (
    <footer className="border-t border-border bg-surface text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo showTagline />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              {t.brand.footerDescription}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="open" className="gap-1">
                <Trophy className="size-3" />
                {t.brand.seasonOpen}
              </Badge>
            </div>
            <div className="flex items-center gap-2 pt-1">
              {SOCIAL_LINKS.filter((social) => Boolean(social.href)).map((social) => {
                const isExternal = social.href.startsWith("http")
                return (
                  <a
                    key={social.name}
                    href={social.href}
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noopener noreferrer" : undefined}
                    aria-label={`${social.name}: ${social.handle}`}
                    title={`${social.name} (${social.handle})`}
                    className="flex size-9 items-center justify-center rounded-xl border border-border bg-white text-foreground transition-colors hover:border-primary-hover hover:bg-primary hover:text-primary-foreground"
                  >
                    <SocialIcon name={social.name} />
                  </a>
                )
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider text-foreground uppercase">
              {t.common.platform}
            </h3>
            <ul className="space-y-2 text-sm">
              {visibleNavItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-muted-foreground transition-colors hover:text-foreground hover:underline hover:decoration-primary hover:decoration-2 hover:underline-offset-4"
                  >
                    {getNavLabel(item.href, item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider text-foreground uppercase">
              {t.common.sportsDivisions}
            </h3>
            <ul className="space-y-2 text-sm">
              {FOOTER_SPORT_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-muted-foreground transition-colors hover:text-foreground hover:underline hover:decoration-primary hover:decoration-2 hover:underline-offset-4"
                  >
                    {getSportLabel(item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold tracking-wider text-foreground uppercase">
              {t.common.contactDesk}
            </h3>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              {CONTACT_INFO.email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 size-4 shrink-0 text-primary-hover" />
                  <a
                    href={`mailto:${CONTACT_INFO.email}`}
                    className="hover:text-foreground hover:underline"
                  >
                    {CONTACT_INFO.email}
                  </a>
                </li>
              )}
              {CONTACT_INFO.phone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="mt-0.5 size-4 shrink-0 text-primary-hover" />
                  <a
                    href={`tel:${CONTACT_INFO.phone.replace(/\s+/g, "")}`}
                    className="hover:text-foreground hover:underline"
                  >
                    {CONTACT_INFO.phone}
                  </a>
                </li>
              )}
              {CONTACT_INFO.location && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary-hover" />
                  <span>{CONTACT_INFO.location}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>{t.brand.copyright}</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/about" className="hover:text-foreground">
              {t.brand.fairPlayRules}
            </Link>
            <Link href="/about" className="hover:text-foreground">
              {t.brand.hostWithUs}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
