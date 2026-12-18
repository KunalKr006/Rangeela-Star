import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"
import type { Database } from "@/types/database"
import { getSupabaseEnv } from "@/lib/supabase/env"

const AUTH_ROUTES = ["/login", "/register"]

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

function isProtectedRoute(pathname: string): boolean {
  return (
    pathname === "/profile" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  )
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const isProtected = isProtectedRoute(pathname)
  const isAuthPage = matchesPrefix(pathname, AUTH_ROUTES)
  const env = getSupabaseEnv()

  if (!env) {
    if (isProtected) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = "/login"
      loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`)
      return NextResponse.redirect(loginUrl)
    }
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value)
        })
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options)
        })
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user && isProtected) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = "/login"
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`)
    return NextResponse.redirect(loginUrl)
  }

  if (user && isAuthPage) {
    const profileUrl = request.nextUrl.clone()
    profileUrl.pathname = "/profile"
    profileUrl.search = ""
    return NextResponse.redirect(profileUrl)
  }

  if (user && matchesPrefix(pathname, ["/admin"])) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle()

    if (profile?.role !== "admin") {
      const profileUrl = request.nextUrl.clone()
      profileUrl.pathname = "/profile"
      profileUrl.searchParams.set("error", "admin_required")
      return NextResponse.redirect(profileUrl)
    }
  }

  return supabaseResponse
}
