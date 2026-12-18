"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ShieldCheck } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ErrorBanner } from "@/components/shared/error-banner"
import { LoginForm } from "@/components/auth/auth-forms"
import { useLanguage } from "@/components/i18n/language-provider"
import { getSafeNextPath } from "@/lib/supabase/env"

export function LoginScreenContent() {
  const { t } = useLanguage()
  const searchParams = useSearchParams()
  const nextPath = getSafeNextPath(searchParams.get("next"), "/profile")
  const callbackError = searchParams.get("error")

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5 px-4 py-10 sm:py-14">
      {callbackError === "auth_callback_failed" && (
        <ErrorBanner
          variant="error"
          title={t.auth.callbackErrorTitle}
          message={t.auth.callbackErrorDesc}
        />
      )}

      {nextPath !== "/profile" && (
        <ErrorBanner
          variant="warning"
          title={t.auth.authRequiredTitle}
          message={nextPath}
        />
      )}

      <Card className="overflow-hidden border-border bg-white shadow-sm">
        <CardHeader className="border-b border-border bg-gradient-to-r from-highlight/70 via-white to-surface pb-4">
          <Badge variant="highlight" className="w-fit gap-1">
            <ShieldCheck className="size-3 text-primary-hover" />
            Supabase Auth
          </Badge>
          <CardTitle className="pt-1 text-2xl font-extrabold text-foreground">
            {t.auth.loginHeading}
          </CardTitle>
          <CardDescription>
            {t.auth.loginSubheading}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <LoginForm nextPath={nextPath} />
          <p className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
            {t.auth.newHere}{" "}
            <Link
              href={`/register?next=${encodeURIComponent(nextPath)}`}
              className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:text-primary-hover"
            >
              {t.auth.createAccountBtn}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
