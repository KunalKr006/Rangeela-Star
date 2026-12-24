import { NextResponse } from "next/server"
import { GetBucketCorsCommand, PutBucketCorsCommand } from "@aws-sdk/client-s3"
import { formatR2Error, requireAdminR2Context } from "@/lib/r2/server"

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "https://rangeela-star.vercel.app",
]

function normalizeOrigin(raw: unknown): string | null {
  if (typeof raw !== "string") return null
  const trimmed = raw.trim().replace(/\/+$/, "")
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null
    }
    return parsed.origin
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  const ctx = await requireAdminR2Context()
  if ("errorResponse" in ctx) return ctx.errorResponse

  const origins = new Set<string>(DEFAULT_ALLOWED_ORIGINS)

  const headerOrigin = normalizeOrigin(request.headers.get("origin"))
  if (headerOrigin) {
    origins.add(headerOrigin)
  }

  try {
    const body = (await request.json()) as { origin?: unknown }
    const bodyOrigin = normalizeOrigin(body?.origin)
    if (bodyOrigin) {
      origins.add(bodyOrigin)
    }
  } catch {
    // Optional JSON body
  }

  try {
    const existing = await ctx.r2Client.send(
      new GetBucketCorsCommand({ Bucket: ctx.r2Config.bucketName })
    )
    for (const rule of existing.CORSRules ?? []) {
      for (const existingOrigin of rule.AllowedOrigins ?? []) {
        if (existingOrigin === "*") {
          origins.add("*")
        } else {
          const clean = normalizeOrigin(existingOrigin)
          if (clean) origins.add(clean)
        }
      }
    }
  } catch {
    // Bucket may not have a CORS policy configured yet.
  }

  const allowedOrigins = Array.from(origins)

  try {
    await ctx.r2Client.send(
      new PutBucketCorsCommand({
        Bucket: ctx.r2Config.bucketName,
        CORSConfiguration: {
          CORSRules: [
            {
              AllowedOrigins: allowedOrigins,
              AllowedMethods: ["GET", "PUT", "HEAD"],
              AllowedHeaders: ["content-type", "content-length"],
              ExposeHeaders: ["ETag"],
              MaxAgeSeconds: 3600,
            },
          ],
        },
      })
    )

    return NextResponse.json({
      configured: true,
      bucket: ctx.r2Config.bucketName,
      allowedOrigins,
    })
  } catch (error) {
    console.error("Failed to configure Cloudflare R2 CORS:", error)
    return NextResponse.json(
      { error: formatR2Error(error, "Could not apply CORS policy to Cloudflare R2 bucket.") },
      { status: 500 }
    )
  }
}
