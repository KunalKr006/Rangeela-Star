import { cn } from "cn"

export function TeamCrest({
  name,
  logoUrl,
  size = "md",
  className,
}: {
  name: string
  logoUrl?: string | null
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")

  const sizeClasses =
    size === "sm"
      ? "size-7 text-[10px]"
      : size === "lg"
        ? "size-14 text-base"
        : "size-10 text-xs"

  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt={`${name} logo`}
        className={cn(
          "shrink-0 rounded-xl border border-border bg-white object-cover",
          sizeClasses,
          className
        )}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl border border-primary/40 bg-highlight font-extrabold text-foreground shadow-xs",
        sizeClasses,
        className
      )}
    >
      {initials || "TM"}
    </span>
  )
}
