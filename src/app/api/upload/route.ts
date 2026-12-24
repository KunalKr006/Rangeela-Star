import { NextResponse } from "next/server"
import { PutObjectCommand } from "@aws-sdk/client-s3"
import {
  buildR2ObjectKey,
  formatR2Error,
  requireAdminR2Context,
} from "@/lib/r2/server"
import {
  SERVER_UPLOAD_MAX_BYTES,
  formatBytes,
  normalizeUploadFolder,
  validateMediaType,
} from "@/lib/r2/media"

export async function POST(request: Request) {
  const ctx = await requireAdminR2Context()
  if ("errorResponse" in ctx) return ctx.errorResponse

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form-data upload payload." },
      { status: 400 }
    )
  }

  const fileEntry = formData.get("file")
  const folderEntry = formData.get("folder")

  if (!(fileEntry instanceof File) || fileEntry.size <= 0) {
    return NextResponse.json(
      { error: "A non-empty file is required." },
      { status: 400 }
    )
  }

  if (fileEntry.size > SERVER_UPLOAD_MAX_BYTES) {
    return NextResponse.json(
      {
        error: `Files larger than ${formatBytes(SERVER_UPLOAD_MAX_BYTES)} must upload directly to Cloudflare R2.`,
      },
      { status: 413 }
    )
  }

  if (typeof folderEntry !== "string") {
    return NextResponse.json(
      {
        error:
          "folder is required and must be one of: profiles/, tournaments/, matches/, posts/.",
      },
      { status: 400 }
    )
  }

  const normalizedFolder = normalizeUploadFolder(folderEntry)
  if (!normalizedFolder) {
    return NextResponse.json(
      {
        error:
          "Invalid folder. Allowed folders: profiles/, tournaments/, matches/, posts/.",
      },
      { status: 400 }
    )
  }

  const mediaInfo = validateMediaType(fileEntry.type)
  if (!mediaInfo) {
    return NextResponse.json(
      {
        error:
          "Unsupported file format. Allowed types: image/jpeg, image/png, image/webp, video/mp4, video/webm.",
      },
      { status: 400 }
    )
  }

  const key = buildR2ObjectKey(
    normalizedFolder,
    ctx.user.id,
    fileEntry.name || "media",
    mediaInfo.extension
  )

  try {
    const buffer = Buffer.from(await fileEntry.arrayBuffer())
    await ctx.r2Client.send(
      new PutObjectCommand({
        Bucket: ctx.r2Config.bucketName,
        Key: key,
        Body: buffer,
        ContentType: mediaInfo.contentType,
      })
    )

    const publicUrl = `${ctx.r2Config.publicUrl}/${key}`

    return NextResponse.json({
      publicUrl,
      key,
      folder: normalizedFolder,
      contentType: mediaInfo.contentType,
      mediaType: mediaInfo.kind,
    })
  } catch (error) {
    console.error("Server upload to Cloudflare R2 failed:", error)
    return NextResponse.json(
      { error: formatR2Error(error, "Failed to upload file to Cloudflare R2.") },
      { status: 500 }
    )
  }
}
