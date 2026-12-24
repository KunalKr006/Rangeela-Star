import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createR2Client, getR2Config } from "@/lib/r2/client"
import { sanitizeObjectBaseName, type UploadFolder } from "@/lib/r2/media"

export async function requireAdminR2Context() {
  const supabase = await createClient()
  if (!supabase) {
    return {
      errorResponse: NextResponse.json(
        { error: "Supabase Auth is not configured on the server." },
        { status: 503 }
      ),
    }
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in to upload media." },
        { status: 401 }
      ),
    }
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (profile?.role !== "admin") {
    return {
      errorResponse: NextResponse.json(
        { error: "Admin permissions required to upload media." },
        { status: 403 }
      ),
    }
  }

  const r2Config = getR2Config()
  if (!r2Config) {
    return {
      errorResponse: NextResponse.json(
        { error: "Cloudflare R2 storage is not configured on the server." },
        { status: 503 }
      ),
    }
  }

  return {
    supabase,
    user,
    r2Config,
    r2Client: createR2Client(r2Config),
  }
}

export function buildR2ObjectKey(
  folder: UploadFolder,
  userId: string,
  filename: string,
  extension: string
): string {
  const safeBaseName = sanitizeObjectBaseName(filename)
  const uniqueSuffix = randomUUID().slice(0, 8)
  return `${folder}${userId}/${Date.now()}-${uniqueSuffix}-${safeBaseName}.${extension}`
}

export function formatR2Error(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) {
    return fallback
  }

  const s3Meta = error as Error & {
    Code?: string
    $metadata?: { httpStatusCode?: number }
  }
  const code = s3Meta.Code || (s3Meta.name !== "Error" ? s3Meta.name : "")
  const status = s3Meta.$metadata?.httpStatusCode
  const prefix = [code, status ? `HTTP ${status}` : ""].filter(Boolean).join(" ")

  if (prefix && s3Meta.message) {
    return `${fallback} (${prefix}: ${s3Meta.message})`
  }
  if (s3Meta.message) {
    return `${fallback} (${s3Meta.message})`
  }
  return fallback
}
