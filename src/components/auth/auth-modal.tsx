"use client"

import { Trophy } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LoginForm, RegisterForm } from "@/components/auth/auth-forms"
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
  tab,
  onTabChange,
  nextPath = "/profile",
}: AuthModalProps) {
  const { t } = useLanguage()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border-border bg-white p-0 sm:max-w-md">
        <DialogHeader className="border-b border-border bg-gradient-to-r from-highlight/80 via-white to-surface px-5 pt-5 pb-4">
          <DialogTitle className="flex items-center gap-2 text-lg font-extrabold text-foreground">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Trophy className="size-4" />
            </span>
            {t.auth.modalTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.auth.modalDesc}
          </DialogDescription>
        </DialogHeader>

        <div className="p-5">
          <Tabs
            value={tab}
            onValueChange={(value) => onTabChange(value as AuthModalTab)}
            className="space-y-4"
          >
            <TabsList className="grid w-full grid-cols-2 bg-surface p-1 ring-1 ring-border">
              <TabsTrigger
                value="login"
                className="text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
              >
                {t.auth.signInTab}
              </TabsTrigger>
              <TabsTrigger
                value="register"
                className="text-xs font-semibold data-active:bg-primary data-active:text-primary-foreground"
              >
                {t.auth.registerTab}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <LoginForm
                nextPath={nextPath}
                onSuccess={() => onOpenChange(false)}
                onSwitchMode={() => onTabChange("register")}
              />
            </TabsContent>

            <TabsContent value="register">
              <RegisterForm
                nextPath={nextPath}
                onSuccess={() => onOpenChange(false)}
                onSwitchMode={() => onTabChange("login")}
              />
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  )
}
