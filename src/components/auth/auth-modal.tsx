"use client"

import { Shield } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { LoginForm } from "@/components/auth/auth-forms"
import { useLanguage } from "@/components/i18n/language-provider"
import type { AuthModalTab } from "@/components/auth/auth-provider"

interface AuthModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tab: AuthModalTab
  onTabChange: (tab: AuthModalTab) => void
  nextPath?: string
}

export function AuthModal({
  open,
  onOpenChange,
  nextPath = "/admin",
}: AuthModalProps) {
  const { t } = useLanguage()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border-border bg-white p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border bg-gradient-to-r from-highlight/80 via-white to-surface px-5 pt-5 pb-4">
          <DialogTitle className="flex items-center gap-2 text-lg font-extrabold text-foreground">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Shield className="size-4" />
            </span>
            {t.auth.modalTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.auth.modalDesc}
          </DialogDescription>
        </DialogHeader>

        <div className="p-5">
          <LoginForm
            nextPath={nextPath}
            onSuccess={() => onOpenChange(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
