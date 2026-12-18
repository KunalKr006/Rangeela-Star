export function getDisplayName(
  fullName: string | null | undefined,
  email?: string | null,
  fallback = "Athlete"
): string {
  const trimmed = fullName?.trim()
  if (trimmed) return trimmed
  const emailHandle = email?.split("@")[0]?.trim()
  return emailHandle || fallback
}

export function getDisplayInitials(
  fullName: string | null | undefined,
  email?: string | null
): string {
  const source = getDisplayName(fullName, email, "RS")
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}
