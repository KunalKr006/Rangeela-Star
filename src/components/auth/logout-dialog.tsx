"use client"

import { useState } from "react"
import { Loader2, LogOut } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/components/i18n/language-provider"

interface LogoutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirmLogout: () => Promise<void>
  userEmail?: string | null
}

export function LogoutDialog({
  open,
  onOpenChange,
  onConfirmLogout,
  userEmail,
}: LogoutDialogProps) {
  const { t } = useLanguage()
  const [signingOut, setSigningOut] = useState(false)

  const handleConfirm = async () => {
    setSigningOut(true)
    try {
      await onConfirmLogout()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-white sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
            <span className="flex size-8 items-center justify-center rounded-xl bg-status-live-bg text-status-live">
              <LogOut className="size-4" />
            </span>
            {t.auth.logoutTitle}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
            {userEmail
              ? `${t.profile.signedInAs} ${userEmail}. ${t.auth.logoutDesc}`
              : t.auth.logoutDesc}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={signingOut}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={signingOut}
            className="gap-1.5 bg-status-live text-white hover:bg-status-live/90"
          >
            {signingOut && <Loader2 className="size-3.5 animate-spin" />}
            {signingOut ? t.auth.signingOut : t.nav.signOut}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
