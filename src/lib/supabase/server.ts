import { cookies } from "next/headers"
import { io } from "next/cache"
import { createServerClient } from "@supabase/ssr"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"
import { getSupabaseEnv } from "@/lib/supabase/env"

export async function createClient(): Promise<SupabaseClient<Database> | null> {
  const env = getSupabaseEnv()
  if (!env) {
    return null
  }

  await io()
  const cookieStore = await cookies()

  return createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        } catch {
          // Server Components cannot mutate cookies directly; proxy.ts handles refresh writes.
        }
      },
    },
  })
}
