"use client"

import { motion } from "framer-motion"
import {
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  WifiOff,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/components/i18n/language-provider"
import { cn } from "cn"

export type ErrorBannerVariant = "error" | "warning" | "offline"

export interface ErrorBannerProps {
  title?: string
  message: string
  variant?: ErrorBannerVariant
  onRetry?: () => void
  isRetrying?: boolean
  onDismiss?: () => void
  actionLabel?: string
  className?: string
}

const VARIANT_STYLES: Record<
  ErrorBannerVariant,
  {
    container: string
    iconWrapper: string
    title: string
    Icon: typeof AlertCircle
  }
> = {
  error: {
    container: "border-status-live/30 bg-status-live-bg text-foreground",
    iconWrapper: "bg-status-live text-white",
    title: "text-status-live-foreground",
    Icon: AlertCircle,
  },
  warning: {
    container: "border-status-award/40 bg-status-award-bg text-foreground",
    iconWrapper: "bg-status-award text-white",
    title: "text-status-award-foreground",
    Icon: AlertTriangle,
  },
  offline: {
    container: "border-primary/50 bg-highlight text-foreground",
    iconWrapper: "bg-primary text-primary-foreground",
    title: "text-foreground",
    Icon: WifiOff,
  },
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof globalThis.Error && error.message) {
    return error.message
  }
  return fallback
}

export function ErrorBanner({
  title = "Unable to load latest match data",
  message,
  variant = "error",
  onRetry,
  isRetrying = false,
  onDismiss,
  actionLabel,
  className,
}: ErrorBannerProps) {
  const { t } = useLanguage()
  const styles = VARIANT_STYLES[variant]
  const Icon = styles.Icon
  const resolvedActionLabel = actionLabel ?? t.common.retry

  return (
    <motion.div
      role="alert"
      aria-live="polite"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={cn(
        "flex flex-col gap-3 rounded-2xl border p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between",
        styles.container,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl shadow-xs",
            styles.iconWrapper
          )}
        >
          <Icon className="size-4.5" />
        </span>
        <div className="space-y-0.5">
          <h3 className={cn("text-sm font-semibold", styles.title)}>{title}</h3>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>

      {(onRetry || onDismiss) && (
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
          {onRetry && (
            <Button
              type="button"
              size="sm"
              variant={variant === "offline" ? "default" : "outline"}
              onClick={onRetry}
              disabled={isRetrying}
              className="gap-1.5 bg-white hover:bg-surface"
            >
              <RefreshCw
                className={cn("size-3.5", isRetrying && "animate-spin")}
              />
              {isRetrying ? t.common.retrying : resolvedActionLabel}
            </Button>
          )}
          {onDismiss && (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={onDismiss}
              aria-label="Dismiss alert"
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      )}
    </motion.div>
  )
}
