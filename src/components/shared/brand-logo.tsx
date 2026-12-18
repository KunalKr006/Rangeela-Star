"use client"

import Image from "next/image"
import Link from "next/link"
import { useLanguage } from "@/components/i18n/language-provider"
import { cn } from "cn"

interface BrandLogoProps {
  className?: string
  showTagline?: boolean
  onClick?: () => void
}

export function BrandLogo({
  className,
  showTagline = false,
  onClick,
}: BrandLogoProps) {
  const { t } = useLanguage()

  return (
    <Link
      href="/"
      onClick={onClick}
      className={cn(
        "group inline-flex shrink-0 items-center gap-1.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:gap-2.5",
        className
      )}
    >
      <span className="relative flex size-9 shrink-0 items-center justify-center transition-transform duration-200 group-hover:scale-105 sm:size-10">
        <Image
          src="/images/logo-transparent.png"
          alt={t.brand.full}
          width={1080}
          height={1101}
          sizes="40px"
          priority
          className="size-full object-contain drop-shadow-xs"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span className="whitespace-nowrap text-sm font-extrabold tracking-tight text-foreground sm:text-lg">
          {t.brand.first}{" "}
          <span className="rounded-md bg-highlight px-1 py-0.5 text-foreground sm:px-1.5">
            {t.brand.second}
          </span>
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[11px] font-medium text-muted-foreground">
            {t.brand.tagline}
          </span>
        )}
      </span>
    </Link>
  )
}
