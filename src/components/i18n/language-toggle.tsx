"use client"

import { Languages } from "lucide-react"
import { useLanguage } from "@/components/i18n/language-provider"
import { cn } from "cn"

export function LanguageToggle({ className }: { className?: string }) {
  const { language, toggleLanguage } = useLanguage()

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={
        language === "en"
          ? "Switch website language to Hindi"
          : "वेबसाइट की भाषा अंग्रेज़ी में बदलें"
      }
      title={language === "en" ? "Switch to Hindi (हिंदी)" : "Switch to English (EN)"}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-border bg-white px-1.5 text-xs font-bold text-foreground shadow-2xs transition-colors hover:border-primary-hover hover:bg-highlight focus-visible:ring-3 focus-visible:ring-ring/50 outline-none sm:h-9 sm:gap-1.5 sm:px-2.5",
        className
      )}
    >
      <Languages className="hidden size-3.5 text-primary-hover sm:inline" aria-hidden="true" />
      <span
        className={cn(
          "rounded-full px-1 py-0.5 text-[10px] leading-none transition-colors sm:px-1.5 sm:text-[11px]",
          language === "en"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground"
        )}
      >
        EN
      </span>
      <span
        className={cn(
          "rounded-full px-1 py-0.5 text-[10px] leading-none transition-colors sm:px-1.5 sm:text-[11px]",
          language === "hi"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground"
        )}
      >
        हिंदी
      </span>
    </button>
  )
}
