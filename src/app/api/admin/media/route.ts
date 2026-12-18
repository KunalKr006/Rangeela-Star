import { NextResponse } from "next/server"
import { DeleteObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3"
import { createClient } from "@/lib/supabase/server"
import { createR2Client, getR2Config } from "@/lib/r2/client"
import { ALLOWED_UPLOAD_FOLDERS } from "@/lib/r2/media"

async function requireAdminUser() {
  const supabase = await createClient()
  if (!supabase) {
    return {
      errorResponse: NextResponse.json(
        { error: "Supabase is not configured." },
        { status: 503 }
      ),
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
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
        { error: "Admin permissions required." },
        { status: 403 }
      ),
    }
  }

  return { supabase, user }
}

function isSafeR2Key(key: string): boolean {
  if (!key || key.includes("..") || key.startsWith("/")) return false
  return ALLOWED_UPLOAD_FOLDERS.some((folder) => key.startsWith(folder))
}

export async function GET() {
  const auth = await requireAdminUser()
  if ("errorResponse" in auth) return auth.errorResponse

  const r2Config = getR2Config()
  if (!r2Config) {
    return NextResponse.json({
      configured: false,
      objects: [],
    })
  }

  try {
    const r2Client = createR2Client(r2Config)
    const result = await r2Client.send(
      new ListObjectsV2Command({
        Bucket: r2Config.bucketName,
        MaxKeys: 100,
      })
    )

    const objects = (result.Contents ?? [])
      .filter((item): item is typeof item & { Key: string } =>
        Boolean(item.Key)
      )
      .map((item) => ({
        key: item.Key,
        size: item.Size ?? 0,
        lastModified: item.LastModified?.toISOString() ?? null,
        publicUrl: `${r2Config.publicUrl}/${item.Key}`,
        folder: item.Key.split("/")[0] ? `${item.Key.split("/")[0]}/` : "",
      }))
      .sort((a, b) =>
        (b.lastModified ?? "").localeCompare(a.lastModified ?? "")
      )

    return NextResponse.json({
      configured: true,
      objects,
    })
  } catch (error) {
    console.error("Failed to list R2 objects:", error)
    return NextResponse.json(
      { error: "Failed to list objects from Cloudflare R2." },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdminUser()
  if ("errorResponse" in auth) return auth.errorResponse

  const r2Config = getR2Config()
  if (!r2Config) {
    return NextResponse.json(
      { error: "Cloudflare R2 is not configured." },
      { status: 503 }
    )
  }

  let body: { key?: unknown }
  try {
    body = (await request.json()) as { key?: unknown }
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 })
  }

  if (typeof body.key !== "string" || !isSafeR2Key(body.key)) {
    return NextResponse.json(
      { error: "A valid storage object key is required." },
      { status: 400 }
    )
  }

  try {
    const r2Client = createR2Client(r2Config)
    await r2Client.send(
      new DeleteObjectCommand({
        Bucket: r2Config.bucketName,
        Key: body.key,
      })
    )

    const publicUrl = `${r2Config.publicUrl}/${body.key}`
    await auth.supabase
      .from("posts")
      .update({ media_url: null, media_type: "text" })
      .eq("media_url", publicUrl)

    return NextResponse.json({ deletedKey: body.key })
  } catch (error) {
    console.error("Failed to delete R2 object:", error)
    return NextResponse.json(
      { error: "Failed to delete object from Cloudflare R2." },
      { status: 500 }
    )
  }
}
