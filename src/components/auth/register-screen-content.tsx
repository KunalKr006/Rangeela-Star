"use client"

import Link from "next/link"
import { ShieldAlert } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { RegisterForm } from "@/components/auth/auth-forms"
import { useLanguage } from "@/components/i18n/language-provider"

export function RegisterScreenContent() {
  const { t } = useLanguage()

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-10 sm:py-14">
      <Card className="overflow-hidden border-border bg-white shadow-sm">
        <CardHeader className="border-b border-border bg-gradient-to-r from-highlight/70 via-white to-surface pb-4">
          <Badge variant="award" className="w-fit gap-1">
            <ShieldAlert className="size-3" />
            {t.auth.adminBadge}
          </Badge>
          <CardTitle className="pt-1 text-2xl font-extrabold text-foreground">
            {t.auth.signupDisabledTitle}
          </CardTitle>
          <CardDescription>
            {t.auth.signupDisabledDesc}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <RegisterForm />
          <p className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
            <Link
              href="/login"
              className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:text-primary-hover"
            >
              {t.auth.backToSignIn}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
