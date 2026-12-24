"use client"

import { useEffect, useId, useRef, useState } from "react"
import { motion } from "framer-motion"
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ErrorBanner } from "@/components/shared/error-banner"
import { useLanguage } from "@/components/i18n/language-provider"
import {
  ALLOWED_IMAGE_MIME_TYPES,
  ALLOWED_MEDIA_MIME_TYPES,
  ALLOWED_VIDEO_MIME_TYPES,
  DEFAULT_MAX_IMAGE_BYTES,
  DEFAULT_MAX_VIDEO_BYTES,
  SERVER_UPLOAD_MAX_BYTES,
  formatBytes,
  inferMediaKindFromUrl,
  validateFileForUpload,
  type AllowedMediaMimeType,
  type MediaKind,
  type UploadFolder,
} from "@/lib/r2/media"
import { cn } from "cn"

export interface UploadedMediaResult {
  publicUrl: string
  key: string
  mediaType: MediaKind
  contentType: AllowedMediaMimeType
  filename: string
  size: number
}

export interface MediaUploaderProps {
  folder: UploadFolder
  accept?: "image" | "video" | "all"
  value?: string | null
  onUploadComplete?: (result: UploadedMediaResult) => void
  onRemove?: () => void
  maxImageSizeMB?: number
  maxVideoSizeMB?: number
  label?: string
  helperText?: string
  disabled?: boolean
  className?: string
}

interface PresignResponse {
  uploadUrl: string
  publicUrl: string
  key: string
  contentType: AllowedMediaMimeType
  mediaType: MediaKind
  error?: string
}

function getAcceptAttribute(accept: "image" | "video" | "all"): string {
  switch (accept) {
    case "image":
      return ALLOWED_IMAGE_MIME_TYPES.join(",")
    case "video":
      return ALLOWED_VIDEO_MIME_TYPES.join(",")
    default:
      return ALLOWED_MEDIA_MIME_TYPES.join(",")
  }
}

function uploadViaServerWithProgress(
  file: File,
  folder: UploadFolder,
  onProgress: (percent: number) => void,
  registerXhr: (xhr: XMLHttpRequest | null) => void
): Promise<Omit<PresignResponse, "uploadUrl">> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    registerXhr(xhr)

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && event.total > 0) {
        const ratio = event.loaded / event.total
        const scaledPercent = Math.min(95, Math.max(10, Math.round(10 + ratio * 85)))
        onProgress(scaledPercent)
      }
    })

    xhr.addEventListener("load", () => {
      registerXhr(null)
      let parsed: Partial<PresignResponse> = {}
      try {
        parsed = JSON.parse(xhr.responseText || "{}") as Partial<PresignResponse>
      } catch {
        // Non-JSON server response
      }

      if (
        xhr.status >= 200 &&
        xhr.status < 300 &&
        parsed.publicUrl &&
        parsed.key &&
        parsed.contentType &&
        parsed.mediaType
      ) {
        onProgress(100)
        resolve({
          publicUrl: parsed.publicUrl,
          key: parsed.key,
          contentType: parsed.contentType,
          mediaType: parsed.mediaType,
        })
      } else {
        reject(
          new Error(
            parsed.error || `Upload failed with status ${xhr.status}.`
          )
        )
      }
    })

    xhr.addEventListener("error", () => {
      registerXhr(null)
      reject(new Error("Network error while uploading media."))
    })

    xhr.addEventListener("abort", () => {
      registerXhr(null)
      reject(new Error("Upload cancelled."))
    })

    const formData = new FormData()
    formData.append("file", file)
    formData.append("folder", folder)

    xhr.open("POST", "/api/upload")
    xhr.send(formData)
  })
}

async function syncR2CorsForCurrentOrigin(): Promise<boolean> {
  try {
    const response = await fetch("/api/admin/media/cors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin:
          typeof window !== "undefined" ? window.location.origin : undefined,
      }),
    })
    return response.ok
  } catch {
    return false
  }
}

function uploadFileWithProgress(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress: (percent: number) => void,
  registerXhr: (xhr: XMLHttpRequest | null) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    registerXhr(xhr)

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && event.total > 0) {
        const ratio = event.loaded / event.total
        const scaledPercent = Math.min(99, Math.max(10, Math.round(10 + ratio * 90)))
        onProgress(scaledPercent)
      }
    })

    xhr.addEventListener("load", () => {
      registerXhr(null)
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100)
        resolve()
      } else {
        reject(
          new Error(
            `R2 storage rejected upload with HTTP ${xhr.status}. Verify bucket CORS and credentials.`
          )
        )
      }
    })

    xhr.addEventListener("error", () => {
      registerXhr(null)
      reject(
        new Error(
          "Network error while uploading directly to Cloudflare R2. Check CORS settings."
        )
      )
    })

    xhr.addEventListener("abort", () => {
      registerXhr(null)
      reject(new Error("Upload cancelled."))
    })

    xhr.open("PUT", uploadUrl)
    xhr.setRequestHeader("Content-Type", contentType)
    xhr.send(file)
  })
}

export function MediaUploader({
  folder,
  accept = "all",
  value,
  onUploadComplete,
  onRemove,
  maxImageSizeMB = DEFAULT_MAX_IMAGE_BYTES / (1024 * 1024),
  maxVideoSizeMB = DEFAULT_MAX_VIDEO_BYTES / (1024 * 1024),
  label,
  helperText,
  disabled = false,
  className,
}: MediaUploaderProps) {
  const { t } = useLanguage()
  const resolvedLabel = label ?? t.tournaments.uploadMedia
  const inputId = useId()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const activeXhrRef = useRef<XMLHttpRequest | null>(null)
  const localObjectUrlRef = useRef<string | null>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [localPreview, setLocalPreview] = useState<{
    url: string
    kind: MediaKind
  } | null>(null)
  const [clearedExternalValue, setClearedExternalValue] = useState(false)
  const [selectedFileMeta, setSelectedFileMeta] = useState<{
    name: string
    size: number
  } | null>(null)
  const [lastSelectedFile, setLastSelectedFile] = useState<File | null>(null)

  const maxImageBytes = maxImageSizeMB * 1024 * 1024
  const maxVideoBytes = maxVideoSizeMB * 1024 * 1024

  const previewUrl =
    localPreview?.url ?? (clearedExternalValue ? null : value ?? null)
  const previewKind =
    localPreview?.kind ??
    (previewUrl ? inferMediaKindFromUrl(previewUrl) : "image")

  useEffect(() => {
    return () => {
      activeXhrRef.current?.abort()
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current)
      }
    }
  }, [])

  const revokeLocalPreview = () => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current)
      localObjectUrlRef.current = null
    }
  }

  const handleCancelUpload = () => {
    activeXhrRef.current?.abort()
    activeXhrRef.current = null
    setIsUploading(false)
    setProgress(0)
    revokeLocalPreview()
    setLocalPreview(null)
  }

  const handleClearMedia = () => {
    handleCancelUpload()
    setSelectedFileMeta(null)
    setLastSelectedFile(null)
    setErrorMessage(null)
    setLocalPreview(null)
    setClearedExternalValue(true)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
    onRemove?.()
  }

  const startUpload = async (file: File) => {
    setErrorMessage(null)

    const validation = validateFileForUpload(file, {
      accept,
      maxImageBytes,
      maxVideoBytes,
    })

    if (!validation.ok) {
      setErrorMessage(validation.error)
      toast.error("Invalid media file", { description: validation.error })
      return
    }

    revokeLocalPreview()
    const objectUrl = URL.createObjectURL(file)
    localObjectUrlRef.current = objectUrl

    setLastSelectedFile(file)
    setSelectedFileMeta({ name: file.name, size: file.size })
    setClearedExternalValue(false)
    setLocalPreview({ url: objectUrl, kind: validation.kind })
    setIsUploading(true)
    setProgress(5)

    try {
      let uploaded: {
        publicUrl: string
        key: string
        mediaType: MediaKind
        contentType: AllowedMediaMimeType
      }

      if (file.size <= SERVER_UPLOAD_MAX_BYTES) {
        uploaded = await uploadViaServerWithProgress(
          file,
          folder,
          setProgress,
          (xhr) => {
            activeXhrRef.current = xhr
          }
        )
      } else {
        const presignResponse = await fetch("/api/upload/presign", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            filename: file.name,
            contentType: validation.contentType,
            folder,
            fileSize: file.size,
          }),
        })

        const payload = (await presignResponse.json()) as PresignResponse

        if (!presignResponse.ok || !payload.uploadUrl || !payload.publicUrl) {
          throw new Error(
            payload.error || `Failed to prepare upload (${presignResponse.status}).`
          )
        }

        setProgress(10)

        try {
          await uploadFileWithProgress(
            payload.uploadUrl,
            file,
            payload.contentType,
            setProgress,
            (xhr) => {
              activeXhrRef.current = xhr
            }
          )
        } catch (directError) {
          const errMsg =
            directError instanceof Error ? directError.message : ""
          const isCorsNetworkFailure = errMsg.includes("Check CORS")

          if (!isCorsNetworkFailure) {
            throw directError
          }

          const synced = await syncR2CorsForCurrentOrigin()
          if (!synced) {
            throw directError
          }

          setProgress(10)
          await uploadFileWithProgress(
            payload.uploadUrl,
            file,
            payload.contentType,
            setProgress,
            (xhr) => {
              activeXhrRef.current = xhr
            }
          )
        }

        uploaded = {
          publicUrl: payload.publicUrl,
          key: payload.key,
          mediaType: payload.mediaType,
          contentType: payload.contentType,
        }
      }

      setIsUploading(false)
      setLocalPreview({ url: uploaded.publicUrl, kind: uploaded.mediaType })
      revokeLocalPreview()

      toast.success("Media uploaded successfully", {
        description: `${file.name} (${formatBytes(file.size)})`,
      })

      onUploadComplete?.({
        publicUrl: uploaded.publicUrl,
        key: uploaded.key,
        mediaType: uploaded.mediaType,
        contentType: uploaded.contentType,
        filename: file.name,
        size: file.size,
      })
    } catch (error) {
      setIsUploading(false)
      setProgress(0)
      const message =
        error instanceof Error
          ? error.message
          : "Upload failed. Please try again."

      if (message !== "Upload cancelled.") {
        setErrorMessage(message)
        toast.error("Upload failed", { description: message })
      }
    }
  }

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      void startUpload(file)
    }
    event.target.value = ""
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!disabled && !isUploading) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (disabled || isUploading) return

    const file = event.dataTransfer.files?.[0]
    if (file) {
      void startUpload(file)
    }
  }

  const formatSummary =
    accept === "image"
      ? `JPG, PNG, WebP up to ${maxImageSizeMB} MB`
      : accept === "video"
        ? `MP4, WebM up to ${maxVideoSizeMB} MB`
        : `Images (${maxImageSizeMB} MB) · Videos (${maxVideoSizeMB} MB)`

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-xs font-semibold text-foreground"
        >
          {resolvedLabel}
        </label>
        <Badge variant="outline" className="bg-surface text-[11px]">
          {formatSummary}
        </Badge>
      </div>

      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        accept={getAcceptAttribute(accept)}
        disabled={disabled || isUploading}
        onChange={handleFileInputChange}
        className="sr-only"
      />

      {errorMessage && (
        <ErrorBanner
          variant="error"
          title="Upload issue"
          message={errorMessage}
          onRetry={
            lastSelectedFile && !isUploading
              ? () => void startUpload(lastSelectedFile)
              : undefined
          }
          onDismiss={() => setErrorMessage(null)}
        />
      )}

      {previewUrl ? (
        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-xs">
          <div className="relative aspect-video w-full bg-surface">
            {previewKind === "video" ? (
              <video
                src={previewUrl}
                controls
                playsInline
                muted
                className="size-full object-contain bg-black/90"
              />
            ) : (
              // Dynamic CDN/object URL preview cannot rely on static next/image domains.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={selectedFileMeta?.name || resolvedLabel}
                className="size-full object-cover"
              />
            )}

            <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
              {isUploading ? (
                <Badge variant="highlight" className="gap-1 shadow-xs">
                  <Loader2 className="size-3 animate-spin" />
                  {t.common.uploading} {progress}%
                </Badge>
              ) : errorMessage ? (
                <Badge variant="live" className="gap-1 shadow-xs">
                  <AlertCircle className="size-3" />
                  Failed
                </Badge>
              ) : (
                <Badge variant="open" className="gap-1 shadow-xs">
                  <CheckCircle2 className="size-3" />
                  {t.common.ready}
                </Badge>
              )}
              <Badge variant="secondary" className="gap-1 bg-white/90 shadow-xs">
                {previewKind === "video" ? (
                  <Film className="size-3" />
                ) : (
                  <ImageIcon className="size-3" />
                )}
                {previewKind}
              </Badge>
            </div>
          </div>

          {isUploading && (
            <div className="border-t border-border bg-highlight/40 px-4 py-2.5">
              <div className="mb-1 flex items-center justify-between text-xs font-semibold text-foreground">
                <span>{t.common.uploadToR2}</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white ring-1 ring-border">
                <motion.div
                  className="h-full rounded-full bg-primary"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ ease: "easeOut", duration: 0.2 }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">
                {selectedFileMeta?.name || "Uploaded media"}
              </p>
              {selectedFileMeta && (
                <p className="text-[11px] text-muted-foreground">
                  {formatBytes(selectedFileMeta.size)}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {isUploading ? (
                <Button
                  type="button"
                  size="xs"
                  variant="destructive"
                  onClick={handleCancelUpload}
                  className="gap-1"
                >
                  <X className="size-3.5" />
                  {t.common.cancel}
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={disabled}
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-1 bg-white"
                  >
                    <RefreshCw className="size-3" />
                    {t.common.replace}
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    disabled={disabled}
                    onClick={handleClearMedia}
                    className="gap-1 text-status-live hover:bg-status-live-bg hover:text-status-live"
                  >
                    <Trash2 className="size-3" />
                    {t.common.remove}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "relative flex min-h-40 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
            isDragging
              ? "border-primary-hover bg-highlight/70"
              : "border-border bg-surface/70 hover:border-primary-hover hover:bg-highlight/30",
            disabled && "pointer-events-none opacity-60"
          )}
        >
          <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
            <UploadCloud className="size-6" />
          </span>
          <p className="text-sm font-bold text-foreground">
            {t.common.dropzoneTitle}
          </p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            {helperText ||
              `Uploads directly to Cloudflare R2 (${folder}) with instant preview.`}
          </p>
          <Button
            type="button"
            size="sm"
            disabled={disabled || isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 gap-1.5"
          >
            <UploadCloud className="size-4" />
            {t.common.selectFile}
          </Button>
        </div>
      )}
    </div>
  )
}
