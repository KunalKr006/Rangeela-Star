"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldAlert,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ErrorBanner } from "@/components/shared/error-banner"
import { createClient } from "@/lib/supabase/client"
import { getSafeNextPath, isSupabaseConfigured } from "@/lib/supabase/env"
import { useAuth } from "@/components/auth/auth-provider"
import { useLanguage } from "@/components/i18n/language-provider"

interface AuthFormProps {
  nextPath?: string
  onSuccess?: () => void
  onSwitchMode?: () => void
}

function SupabaseUnconfiguredNotice() {
  const { t } = useLanguage()
  return (
    <ErrorBanner
      variant="warning"
      title={t.auth.missingEnvTitle}
      message={t.auth.missingEnvDesc}
    />
  )
}

export function LoginForm({
  nextPath = "/admin",
  onSuccess,
}: AuthFormProps) {
  const router = useRouter()
  const { refreshSession } = useAuth()
  const { t } = useLanguage()
  const configured = isSupabaseConfigured()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setErrorMessage(null)

    const supabase = createClient()
    if (!supabase) {
      setErrorMessage(
        "Supabase credentials are not configured yet. Update .env.local first."
      )
      return
    }

    setSubmitting(true)
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error || !data.user) {
      setSubmitting(false)
      setErrorMessage(error?.message || "Invalid login credentials.")
      return
    }

    const { data: profileRow, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle()

    if (profileError || profileRow?.role !== "admin") {
      await supabase.auth.signOut()
      await refreshSession()
      setSubmitting(false)
      setErrorMessage(t.auth.adminOnlyErrorDesc)
      return
    }

    await refreshSession()
    setSubmitting(false)
    toast.success("Welcome back, Admin!")
    onSuccess?.()

    const destination = getSafeNextPath(nextPath, "/admin")
    router.push(destination)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!configured && <SupabaseUnconfiguredNotice />}
      {errorMessage && (
        <ErrorBanner
          variant="error"
          title={t.auth.adminOnlyErrorTitle}
          message={errorMessage}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="login-email"
          className="text-xs font-semibold text-foreground"
        >
          {t.auth.emailLabel}
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            placeholder="admin@rangeelastar.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10 bg-white pl-9"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="login-password"
          className="text-xs font-semibold text-foreground"
        >
          {t.auth.passwordLabel}
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="login-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={6}
            autoComplete="current-password"
            placeholder="Enter admin password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-10 bg-white pr-10 pl-9"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        className="h-10 w-full gap-2"
        disabled={submitting || !configured}
      >
        {submitting && <Loader2 className="size-4 animate-spin" />}
        {submitting ? t.auth.signingInBtn : t.auth.signInBtn}
      </Button>

      <p className="rounded-xl border border-border bg-surface px-3 py-2 text-center text-[11px] text-muted-foreground">
        {t.auth.signupDisabledNote}
      </p>
    </form>
  )
}

export function RegisterForm({ onSwitchMode }: AuthFormProps) {
  const { t } = useLanguage()

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 text-center">
      <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-highlight text-foreground ring-1 ring-primary/50">
        <ShieldAlert className="size-5 text-status-award" />
      </span>
      <div className="space-y-1.5">
        <h3 className="text-base font-bold text-foreground">
          {t.auth.signupDisabledTitle}
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t.auth.signupDisabledDesc}
        </p>
      </div>
      {onSwitchMode && (
        <Button type="button" variant="outline" size="sm" onClick={onSwitchMode}>
          {t.auth.backToSignIn}
        </Button>
      )}
    </div>
  )
}
