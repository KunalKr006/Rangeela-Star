"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Sparkles } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { RegisterForm } from "@/components/auth/auth-forms"
import { useLanguage } from "@/components/i18n/language-provider"
import { getSafeNextPath } from "@/lib/supabase/env"

export function RegisterScreenContent() {
  const { t } = useLanguage()
  const searchParams = useSearchParams()
  const nextPath = getSafeNextPath(searchParams.get("next"), "/profile")

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-5 px-4 py-10 sm:py-14">
      <Card className="overflow-hidden border-border bg-white shadow-sm">
        <CardHeader className="border-b border-border bg-gradient-to-r from-highlight/70 via-white to-surface pb-4">
          <Badge variant="open" className="w-fit gap-1">
            <Sparkles className="size-3" />
            {t.auth.joinCommunityBadge}
          </Badge>
          <CardTitle className="pt-1 text-2xl font-extrabold text-foreground">
            {t.auth.registerHeading}
          </CardTitle>
          <CardDescription>
            {t.auth.registerSubheading}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <RegisterForm nextPath={nextPath} />
          <p className="border-t border-border pt-4 text-center text-xs text-muted-foreground">
            {t.auth.alreadyRegistered}{" "}
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:text-primary-hover"
            >
              {t.auth.signInInstead}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
