"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { isSupabaseConfigured } from "@/lib/supabase/env"
import type { ProfileRow } from "@/types/database"
import { AuthModal } from "@/components/auth/auth-modal"
import { LogoutDialog } from "@/components/auth/logout-dialog"

export type AuthModalTab = "login" | "register"

interface AuthContextValue {
  user: User | null
  profile: ProfileRow | null
  isLoading: boolean
  isConfigured: boolean
  authModalOpen: boolean
  authModalTab: AuthModalTab
  authModalNextPath: string
  openAuthModal: (tab?: AuthModalTab, nextPath?: string) => void
  closeAuthModal: () => void
  logoutDialogOpen: boolean
  openLogoutDialog: () => void
  closeLogoutDialog: () => void
  refreshSession: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const configured = isSupabaseConfigured()

  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [isLoading, setIsLoading] = useState(configured)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>("login")
  const [authModalNextPath, setAuthModalNextPath] = useState("/admin")
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)

  useLayoutEffect(() => {
    return () => {
      setAuthModalOpen(false)
      setLogoutDialogOpen(false)
    }
  }, [])

  const fetchProfile = useCallback(async (userId: string) => {
    const supabase = createClient()
    if (!supabase) return null

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle()

    if (error) {
      return null
    }
    return data
  }, [])

  const refreshSession = useCallback(async () => {
    const supabase = createClient()
    if (!supabase) {
      setUser(null)
      setProfile(null)
      setIsLoading(false)
      return
    }

    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser()

    setUser(currentUser)
    if (currentUser) {
      const profileRow = await fetchProfile(currentUser.id)
      if (profileRow?.role !== "admin") {
        await supabase.auth.signOut()
        setUser(null)
        setProfile(null)
      } else {
        setProfile(profileRow)
      }
    } else {
      setProfile(null)
    }
    setIsLoading(false)
  }, [fetchProfile])

  useEffect(() => {
    const supabase = createClient()
    if (!supabase) {
      return
    }

    let mounted = true

    supabase.auth.getUser().then(async ({ data: { user: currentUser } }) => {
      if (!mounted) return
      if (currentUser) {
        const profileRow = await fetchProfile(currentUser.id)
        if (!mounted) return
        if (profileRow?.role !== "admin") {
          await supabase.auth.signOut()
          if (mounted) {
            setUser(null)
            setProfile(null)
          }
        } else {
          setUser(currentUser)
          setProfile(profileRow)
        }
      } else {
        setUser(null)
        setProfile(null)
      }
      if (mounted) setIsLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return
      const sessionUser = session?.user ?? null
      if (sessionUser) {
        const profileRow = await fetchProfile(sessionUser.id)
        if (!mounted) return
        if (profileRow?.role !== "admin") {
          await supabase.auth.signOut()
          if (mounted) {
            setUser(null)
            setProfile(null)
          }
        } else {
          setUser(sessionUser)
          setProfile(profileRow)
        }
      } else {
        setUser(null)
        setProfile(null)
      }
      setIsLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [fetchProfile])

  const openAuthModal = useCallback(
    (tab: AuthModalTab = "login", nextPath = "/admin") => {
      setAuthModalTab(tab)
      setAuthModalNextPath(nextPath)
      setAuthModalOpen(true)
    },
    []
  )

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false)
  }, [])

  const openLogoutDialog = useCallback(() => {
    setLogoutDialogOpen(true)
  }, [])

  const closeLogoutDialog = useCallback(() => {
    setLogoutDialogOpen(false)
  }, [])

  const signOut = useCallback(async () => {
    const supabase = createClient()
    if (supabase) {
      const { error } = await supabase.auth.signOut()
      if (error) {
        toast.error("Failed to sign out", {
          description: error.message,
        })
        return
      }
    }

    setUser(null)
    setProfile(null)
    setLogoutDialogOpen(false)
    toast.success("Signed out of Rangeela Star")

    const currentPath =
      typeof window !== "undefined" ? window.location.pathname : ""
    if (currentPath.startsWith("/profile") || currentPath.startsWith("/admin")) {
      router.push("/")
    }
    router.refresh()
  }, [router])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      isLoading,
      isConfigured: configured,
      authModalOpen,
      authModalTab,
      authModalNextPath,
      openAuthModal,
      closeAuthModal,
      logoutDialogOpen,
      openLogoutDialog,
      closeLogoutDialog,
      refreshSession,
      signOut,
    }),
    [
      user,
      profile,
      isLoading,
      configured,
      authModalOpen,
      authModalTab,
      authModalNextPath,
      openAuthModal,
      closeAuthModal,
      logoutDialogOpen,
      openLogoutDialog,
      closeLogoutDialog,
      refreshSession,
      signOut,
    ]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal
        open={authModalOpen}
        onOpenChange={setAuthModalOpen}
        tab={authModalTab}
        onTabChange={setAuthModalTab}
        nextPath={authModalNextPath}
      />
      <LogoutDialog
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        onConfirmLogout={signOut}
        userEmail={user?.email}
      />
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider")
  }
  return ctx
}
