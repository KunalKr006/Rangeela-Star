import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { PutObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { createClient } from "@/lib/supabase/server"
import { createR2Client, getR2Config } from "@/lib/r2/client"
import {
  DEFAULT_MAX_IMAGE_BYTES,
  DEFAULT_MAX_VIDEO_BYTES,
  formatBytes,
  normalizeUploadFolder,
  sanitizeObjectBaseName,
  validateMediaType,
} from "@/lib/r2/media"

interface PresignRequestBody {
  filename?: unknown
  contentType?: unknown
  folder?: unknown
  fileSize?: unknown
}

const PRESIGN_EXPIRES_IN_SECONDS = 300

export async function POST(request: Request) {
  const supabase = await createClient()
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase Auth is not configured on the server." },
      { status: 503 }
    )
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json(
      { error: "Authentication required. Please sign in to upload media." },
      { status: 401 }
    )
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (profile?.role !== "admin") {
    return NextResponse.json(
      { error: "Admin permissions required to upload media." },
      { status: 403 }
    )
  }

  const r2Config = getR2Config()
  if (!r2Config) {
    return NextResponse.json(
      { error: "Cloudflare R2 storage is not configured on the server." },
      { status: 503 }
    )
  }

  let body: PresignRequestBody
  try {
    body = (await request.json()) as PresignRequestBody
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request payload." },
      { status: 400 }
    )
  }

  if (typeof body.filename !== "string" || body.filename.trim().length === 0) {
    return NextResponse.json(
      { error: "A valid filename is required." },
      { status: 400 }
    )
  }

  if (body.filename.length > 255) {
    return NextResponse.json(
      { error: "Filename must be 255 characters or fewer." },
      { status: 400 }
    )
  }

  if (typeof body.contentType !== "string") {
    return NextResponse.json(
      { error: "contentType is required." },
      { status: 400 }
    )
  }

  const mediaInfo = validateMediaType(body.contentType)
  if (!mediaInfo) {
    return NextResponse.json(
      {
        error:
          "Unsupported contentType. Allowed types: image/jpeg, image/png, image/webp, video/mp4, video/webm.",
      },
      { status: 400 }
    )
  }

  if (typeof body.folder !== "string") {
    return NextResponse.json(
      {
        error:
          "folder is required and must be one of: profiles/, tournaments/, matches/, posts/.",
      },
      { status: 400 }
    )
  }

  const normalizedFolder = normalizeUploadFolder(body.folder)
  if (!normalizedFolder) {
    return NextResponse.json(
      {
        error:
          "Invalid folder. Allowed folders: profiles/, tournaments/, matches/, posts/.",
      },
      { status: 400 }
    )
  }

  if (body.fileSize !== undefined) {
    if (
      typeof body.fileSize !== "number" ||
      !Number.isFinite(body.fileSize) ||
      body.fileSize <= 0
    ) {
      return NextResponse.json(
        { error: "fileSize must be a positive number of bytes." },
        { status: 400 }
      )
    }

    const maxAllowed =
      mediaInfo.kind === "image"
        ? DEFAULT_MAX_IMAGE_BYTES
        : DEFAULT_MAX_VIDEO_BYTES

    if (body.fileSize > maxAllowed) {
      return NextResponse.json(
        {
          error: `File exceeds maximum allowed ${mediaInfo.kind} size (${formatBytes(maxAllowed)}).`,
        },
        { status: 413 }
      )
    }
  }

  const safeBaseName = sanitizeObjectBaseName(body.filename)
  const uniqueSuffix = randomUUID().slice(0, 8)
  const key = `${normalizedFolder}${user.id}/${Date.now()}-${uniqueSuffix}-${safeBaseName}.${mediaInfo.extension}`

  try {
    const r2Client = createR2Client(r2Config)
    const command = new PutObjectCommand({
      Bucket: r2Config.bucketName,
      Key: key,
      ContentType: mediaInfo.contentType,
    })

    const uploadUrl = await getSignedUrl(r2Client, command, {
      expiresIn: PRESIGN_EXPIRES_IN_SECONDS,
    })

    const publicUrl = `${r2Config.publicUrl}/${key}`

    return NextResponse.json({
      uploadUrl,
      publicUrl,
      key,
      folder: normalizedFolder,
      contentType: mediaInfo.contentType,
      mediaType: mediaInfo.kind,
      expiresIn: PRESIGN_EXPIRES_IN_SECONDS,
    })
  } catch (error) {
    console.error("Failed to generate R2 presigned URL:", error)
    return NextResponse.json(
      { error: "Failed to generate presigned upload URL." },
      { status: 500 }
    )
  }
}
