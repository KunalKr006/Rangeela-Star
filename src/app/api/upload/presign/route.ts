import { NextResponse } from "next/server"
import { PutObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { buildR2ObjectKey, requireAdminR2Context } from "@/lib/r2/server"
import {
  DEFAULT_MAX_IMAGE_BYTES,
  DEFAULT_MAX_VIDEO_BYTES,
  formatBytes,
  normalizeUploadFolder,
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
  const ctx = await requireAdminR2Context()
  if ("errorResponse" in ctx) return ctx.errorResponse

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
      { error: "filename is required." },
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

  const key = buildR2ObjectKey(
    normalizedFolder,
    ctx.user.id,
    body.filename,
    mediaInfo.extension
  )

  try {
    const command = new PutObjectCommand({
      Bucket: ctx.r2Config.bucketName,
      Key: key,
      ContentType: mediaInfo.contentType,
    })

    const uploadUrl = await getSignedUrl(ctx.r2Client, command, {
      expiresIn: PRESIGN_EXPIRES_IN_SECONDS,
    })

    const publicUrl = `${ctx.r2Config.publicUrl}/${key}`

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
