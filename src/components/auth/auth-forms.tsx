"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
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
  nextPath = "/profile",
  onSuccess,
  onSwitchMode,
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
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      setSubmitting(false)
      setErrorMessage(error.message)
      return
    }

    await refreshSession()
    setSubmitting(false)
    toast.success("Welcome back to Rangeela Star!")
    onSuccess?.()

    const destination = getSafeNextPath(nextPath, "/profile")
    router.push(destination)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!configured && <SupabaseUnconfiguredNotice />}
      {errorMessage && (
        <ErrorBanner
          variant="error"
          title="Sign in failed"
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
            placeholder="athlete@rangeelastar.com"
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
            placeholder="Enter your password"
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

      {onSwitchMode && (
        <p className="text-center text-xs text-muted-foreground">
          {t.auth.newHere}{" "}
          <button
            type="button"
            onClick={onSwitchMode}
            className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:text-primary-hover"
          >
            {t.auth.createAccountBtn}
          </button>
        </p>
      )}
    </form>
  )
}

export function RegisterForm({
  nextPath = "/profile",
  onSuccess,
  onSwitchMode,
}: AuthFormProps) {
  const router = useRouter()
  const { refreshSession } = useAuth()
  const { t } = useLanguage()
  const configured = isSupabaseConfigured()

  const [fullName, setFullName] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null)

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

    const cleanUsername = username
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")

    if (cleanUsername.length < 3) {
      setErrorMessage(
        "Username must be at least 3 characters (letters, numbers, underscores)."
      )
      return
    }

    const safeNext = getSafeNextPath(nextPath, "/profile")
    const callbackUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
        : undefined

    setSubmitting(true)
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: callbackUrl,
        data: {
          full_name: fullName.trim(),
          username: cleanUsername,
        },
      },
    })

    if (error) {
      setSubmitting(false)
      setErrorMessage(error.message)
      return
    }

    if (data.session) {
      await refreshSession()
      setSubmitting(false)
      toast.success("Account created! Welcome to Rangeela Star.")
      onSuccess?.()
      router.push(safeNext)
      router.refresh()
      return
    }

    setSubmitting(false)
    setConfirmationEmail(email.trim())
    toast.info("Verification link sent", {
      description: `Check ${email.trim()} to confirm your account.`,
    })
  }

  if (confirmationEmail) {
    return (
      <div className="space-y-4 rounded-2xl border border-status-open/30 bg-status-open-bg p-5 text-center">
        <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-status-open text-white">
          <CheckCircle2 className="size-6" />
        </span>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-foreground">
            {t.auth.verifyEmailTitle}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t.auth.verifyEmailDesc}{" "}
            <span className="font-semibold text-foreground">
              {confirmationEmail}
            </span>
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

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      {!configured && <SupabaseUnconfiguredNotice />}
      {errorMessage && (
        <ErrorBanner
          variant="error"
          title="Registration failed"
          message={errorMessage}
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="register-fullname"
            className="text-xs font-semibold text-foreground"
          >
            {t.auth.fullNameLabel}
          </label>
          <div className="relative">
            <UserIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="register-fullname"
              type="text"
              required
              autoComplete="name"
              placeholder="Your full name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="h-10 bg-white pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-username"
            className="text-xs font-semibold text-foreground"
          >
            {t.auth.usernameLabel}
          </label>
          <Input
            id="register-username"
            type="text"
            required
            autoComplete="username"
            placeholder="your_username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            className="h-10 bg-white"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-email"
          className="text-xs font-semibold text-foreground"
        >
          {t.auth.emailLabel}
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="register-email"
            type="email"
            required
            autoComplete="email"
            placeholder="athlete@rangeelastar.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-10 bg-white pl-9"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="register-password"
          className="text-xs font-semibold text-foreground"
        >
          {t.auth.passwordLabel}
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="register-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="At least 6 characters"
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
        {submitting ? t.auth.creatingAccountBtn : t.auth.createAccountBtn}
      </Button>

      {onSwitchMode && (
        <p className="text-center text-xs text-muted-foreground">
          {t.auth.alreadyRegistered}{" "}
          <button
            type="button"
            onClick={onSwitchMode}
            className="font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:text-primary-hover"
          >
            {t.auth.signInInstead}
          </button>
        </p>
      )}
    </form>
  )
}
