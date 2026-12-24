export const ALLOWED_UPLOAD_FOLDERS = [
  "profiles/",
  "tournaments/",
  "matches/",
  "posts/",
] as const

export type UploadFolder = (typeof ALLOWED_UPLOAD_FOLDERS)[number]

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const

export const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/webm",
] as const

export const ALLOWED_MEDIA_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_VIDEO_MIME_TYPES,
] as const

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
export type AllowedVideoMimeType = (typeof ALLOWED_VIDEO_MIME_TYPES)[number]
export type AllowedMediaMimeType = (typeof ALLOWED_MEDIA_MIME_TYPES)[number]
export type MediaKind = "image" | "video"

export const SERVER_UPLOAD_MAX_BYTES = 4 * 1024 * 1024 // 4 MB (Vercel body limit safe)
export const DEFAULT_MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB
export const DEFAULT_MAX_VIDEO_BYTES = 100 * 1024 * 1024 // 100 MB

const MIME_TO_EXTENSION: Record<AllowedMediaMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
}

const MIME_ALIASES: Record<string, AllowedMediaMimeType> = {
  "image/jpg": "image/jpeg",
}

export function normalizeUploadFolder(folder: string): UploadFolder | null {
  const trimmed = folder.trim().toLowerCase()
  const withSlash = trimmed.endsWith("/") ? trimmed : `${trimmed}/`
  return (ALLOWED_UPLOAD_FOLDERS as readonly string[]).includes(withSlash)
    ? (withSlash as UploadFolder)
    : null
}

export function validateMediaType(contentType: string): {
  kind: MediaKind
  contentType: AllowedMediaMimeType
  extension: string
} | null {
  const normalizedRaw = contentType.trim().toLowerCase().split(";")[0]?.trim()
  if (!normalizedRaw) return null

  const canonical =
    MIME_ALIASES[normalizedRaw] ?? (normalizedRaw as AllowedMediaMimeType)

  if ((ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(canonical)) {
    return {
      kind: "image",
      contentType: canonical,
      extension: MIME_TO_EXTENSION[canonical],
    }
  }

  if ((ALLOWED_VIDEO_MIME_TYPES as readonly string[]).includes(canonical)) {
    return {
      kind: "video",
      contentType: canonical,
      extension: MIME_TO_EXTENSION[canonical],
    }
  }

  return null
}

export function sanitizeObjectBaseName(filename: string): string {
  const leaf = filename.split(/[/\\]/).pop() ?? "media"
  const withoutExtension = leaf.replace(/\.[^.]+$/, "")
  const slug = withoutExtension
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)

  return slug || "media"
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(0)} KB`
  const mb = kb / 1024
  return `${mb.toFixed(1)} MB`
}

export function inferMediaKindFromUrl(url: string): MediaKind {
  const clean = url.split("?")[0]?.toLowerCase() ?? ""
  if (clean.endsWith(".mp4") || clean.endsWith(".webm")) {
    return "video"
  }
  return "image"
}

export function validateFileForUpload(
  file: File,
  options: {
    accept?: "image" | "video" | "all"
    maxImageBytes?: number
    maxVideoBytes?: number
  } = {}
):
  | {
      ok: true
      kind: MediaKind
      contentType: AllowedMediaMimeType
      extension: string
    }
  | {
      ok: false
      error: string
    } {
  const accept = options.accept ?? "all"
  const maxImageBytes = options.maxImageBytes ?? DEFAULT_MAX_IMAGE_BYTES
  const maxVideoBytes = options.maxVideoBytes ?? DEFAULT_MAX_VIDEO_BYTES

  const mediaInfo = validateMediaType(file.type)
  if (!mediaInfo) {
    return {
      ok: false,
      error:
        "Unsupported file format. Allowed formats: JPG, PNG, WebP images or MP4, WebM videos.",
    }
  }

  if (accept === "image" && mediaInfo.kind !== "image") {
    return {
      ok: false,
      error: "Only JPG, PNG, or WebP images are allowed here.",
    }
  }

  if (accept === "video" && mediaInfo.kind !== "video") {
    return {
      ok: false,
      error: "Only MP4 or WebM videos are allowed here.",
    }
  }

  if (file.size <= 0) {
    return {
      ok: false,
      error: "The selected file is empty.",
    }
  }

  const limit = mediaInfo.kind === "image" ? maxImageBytes : maxVideoBytes
  if (file.size > limit) {
    return {
      ok: false,
      error: `${mediaInfo.kind === "image" ? "Images" : "Videos"} must be ${formatBytes(limit)} or smaller (selected file is ${formatBytes(file.size)}).`,
    }
  }

  return {
    ok: true,
    ...mediaInfo,
  }
}
