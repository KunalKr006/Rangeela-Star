export type NavIconKey = "home" | "tournaments" | "about" | "profile"

export interface NavItem {
  label: string
  href: string
  icon: NavIconKey
  description: string
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Home",
    href: "/",
    icon: "home",
    description: "Featured tournaments & live match pulse",
  },
  {
    label: "Tournaments",
    href: "/tournaments",
    icon: "tournaments",
    description: "Browse open brackets, leagues & schedules",
  },
  {
    label: "About",
    href: "/about",
    icon: "about",
    description: "Our football community mission & info",
  },
  {
    label: "My Profile",
    href: "/profile",
    icon: "profile",
    description: "Stats, registrations, badges & awards",
  },
]

export const FOOTER_SPORT_LINKS = [
  { label: "Football Tournaments", href: "/tournaments" },
]

export const CONTACT_INFO = {
  email: "",
  phone: "",
  location: "Tirilbasa, Chaibasa, Jharkhand",
}

export const SOCIAL_LINKS = [
  {
    name: "Instagram",
    href: "",
    handle: "",
  },
  {
    name: "YouTube",
    href: "",
    handle: "",
  },
  {
    name: "Email",
    href: "",
    handle: "",
  },
]
