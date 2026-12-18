import { Home, Info, Trophy, User } from "lucide-react"
import type { NavIconKey } from "@/lib/navigation"

const ICON_MAP: Record<NavIconKey, typeof Home> = {
  home: Home,
  tournaments: Trophy,
  about: Info,
  profile: User,
}

export function NavIcon({
  name,
  className,
}: {
  name: NavIconKey
  className?: string
}) {
  const Icon = ICON_MAP[name]
  return <Icon className={className} aria-hidden="true" />
}
