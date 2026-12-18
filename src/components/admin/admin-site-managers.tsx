"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  FileImage,
  HardDrive,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ErrorBanner } from "@/components/shared/error-banner"
import { useLanguage } from "@/components/i18n/language-provider"
import { createClient } from "@/lib/supabase/client"
import { formatBytes, inferMediaKindFromUrl } from "@/lib/r2/media"
import type { AdminMediaObjectItem } from "@/lib/admin-types"
import type { Json, SiteAboutRow } from "@/types/database"

export function MediaCleanupManager() {
  const { t } = useLanguage()
  const [objects, setObjects] = useState<AdminMediaObjectItem[]>([])
  const [configured, setConfigured] = useState(true)
  const [loading, setLoading] = useState(true)
  const [folderFilter, setFolderFilter] = useState("all")
  const [deletingKey, setDeletingKey] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const fetchR2Objects = useCallback(async () => {
    const res = await fetch("/api/admin/media")
    const data = (await res.json()) as {
      configured?: boolean
      objects?: AdminMediaObjectItem[]
      error?: string
    }
    if (!res.ok) {
      throw new Error(data.error || "Failed to list R2 media.")
    }
    return {
      configured: Boolean(data.configured),
      objects: data.objects ?? [],
    }
  }, [])

  const handleRefresh = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const result = await fetchR2Objects()
      setConfigured(result.configured)
      setObjects(result.objects)
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to load R2 objects."
      )
    } finally {
      setLoading(false)
    }
  }, [fetchR2Objects])

  useEffect(() => {
    let active = true
    fetchR2Objects()
      .then((result) => {
        if (!active) return
        setConfigured(result.configured)
        setObjects(result.objects)
        setLoading(false)
      })
      .catch((err) => {
        if (!active) return
        setErrorMsg(
          err instanceof Error ? err.message : "Unable to load R2 objects."
        )
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchR2Objects])

  const handleDeleteObject = async (key: string) => {
    setDeletingKey(key)
    try {
      const res = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      })
      const payload = (await res.json()) as { error?: string }
      if (!res.ok) {
        throw new Error(payload.error || "Failed to delete R2 file.")
      }
      setObjects((prev) => prev.filter((item) => item.key !== key))
      toast.success("Deleted media from Cloudflare R2")
    } catch (err) {
      toast.error("R2 cleanup failed", {
        description: err instanceof Error ? err.message : "Try again.",
      })
    } finally {
      setDeletingKey(null)
    }
  }

  const visibleObjects =
    folderFilter === "all"
      ? objects
      : objects.filter((o) => o.folder === folderFilter)

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="flex flex-col gap-3 border-b border-border bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 text-base font-extrabold">
          <HardDrive className="size-4 text-primary-hover" />
          {t.admin.mediaTitle} ({visibleObjects.length})
        </CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="h-8 rounded-lg border border-input bg-white px-2.5 text-xs"
          >
            <option value="all">{t.admin.allFolders}</option>
            <option value="profiles/">profiles/</option>
            <option value="tournaments/">tournaments/</option>
            <option value="matches/">matches/</option>
            <option value="posts/">posts/</option>
          </select>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => void handleRefresh()}
            className="gap-1 bg-white"
          >
            <RefreshCw className="size-3" />
            {t.common.refresh}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-5">
        {!configured && (
          <ErrorBanner
            variant="warning"
            title="Cloudflare R2 not configured"
            message="Add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_URL to .env.local to browse and clean up R2 objects."
          />
        )}
        {errorMsg && (
          <ErrorBanner
            variant="error"
            title="R2 error"
            message={errorMsg}
            onRetry={() => void handleRefresh()}
          />
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading objects from Cloudflare R2...
          </div>
        ) : visibleObjects.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleObjects.map((obj) => {
              const kind = inferMediaKindFromUrl(obj.key)
              return (
                <div
                  key={obj.key}
                  className="overflow-hidden rounded-xl border border-border bg-surface/60"
                >
                  <div className="relative aspect-video bg-black/5">
                    {kind === "video" ? (
                      <video
                        src={obj.publicUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="size-full bg-black object-contain"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={obj.publicUrl}
                        alt={obj.key}
                        className="size-full object-cover"
                      />
                    )}
                    <Badge
                      variant="highlight"
                      className="absolute top-2 left-2 text-[10px]"
                    >
                      {obj.folder}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {obj.key.split("/").pop()}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatBytes(obj.size)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant="destructive"
                      disabled={deletingKey === obj.key}
                      onClick={() => handleDeleteObject(obj.key)}
                      className="gap-1"
                    >
                      {deletingKey === obj.key ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Trash2 className="size-3" />
                      )}
                      {t.common.delete}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          configured && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface p-8 text-center">
              <FileImage className="mb-2 size-6 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">
                {t.admin.noMedia}
              </p>
            </div>
          )
        )}
      </CardContent>
    </Card>
  )
}

interface TeamMemberDraft {
  name: string
  role: string
  city: string
}

interface MilestoneDraft {
  year: string
  title: string
  detail: string
}

export function SiteAboutManager({
  siteAbout,
}: {
  siteAbout: SiteAboutRow | null
}) {
  const router = useRouter()
  const { t } = useLanguage()
  const [aboutId, setAboutId] = useState(siteAbout?.id ?? null)
  const [founderInfo, setFounderInfo] = useState(siteAbout?.founder_info ?? "")
  const [contactEmail, setContactEmail] = useState(
    siteAbout?.contact_email ?? "hello@rangeelastar.com"
  )
  const [location, setLocation] = useState(
    siteAbout?.location ?? "Tirilbasa, Chaibasa"
  )

  const [teamMembers, setTeamMembers] = useState<TeamMemberDraft[]>(() => {
    const raw = siteAbout?.organizing_team_json
    if (Array.isArray(raw)) {
      return raw.map((item) => {
        const rec = item as Record<string, unknown>
        return {
          name: String(rec?.name ?? ""),
          role: String(rec?.role ?? ""),
          city: String(rec?.city ?? ""),
        }
      })
    }
    return []
  })

  const [milestones, setMilestones] = useState<MilestoneDraft[]>(() => {
    const raw = siteAbout?.milestones_json
    if (Array.isArray(raw)) {
      return raw.map((item) => {
        const rec = item as Record<string, unknown>
        return {
          year: String(rec?.year ?? ""),
          title: String(rec?.title ?? ""),
          detail: String(rec?.detail ?? ""),
        }
      })
    }
    return []
  })

  const [saving, setSaving] = useState(false)

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    const supabase = createClient()
    if (!supabase) return

    setSaving(true)
    const payload = {
      founder_info: founderInfo.trim(),
      contact_email: contactEmail.trim(),
      location: location.trim(),
      organizing_team_json: teamMembers as unknown as Json,
      milestones_json: milestones as unknown as Json,
    }

    if (aboutId) {
      const { error } = await supabase
        .from("site_about")
        .update(payload)
        .eq("id", aboutId)
      setSaving(false)
      if (error) {
        toast.error("Failed to update About info", {
          description: error.message,
        })
        return
      }
    } else {
      const { data: created, error } = await supabase
        .from("site_about")
        .insert(payload)
        .select("id")
        .single()
      setSaving(false)
      if (error || !created) {
        toast.error("Failed to save About info", {
          description: error?.message,
        })
        return
      }
      setAboutId(created.id)
    }

    toast.success("Founder, Team & About page updated!")
    router.refresh()
  }

  return (
    <Card className="border-border bg-white shadow-xs">
      <CardHeader className="border-b border-border bg-surface px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-extrabold">
          <Info className="size-4 text-primary-hover" />
          {t.admin.aboutTitle}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              {t.admin.founderStoryLabel}
            </label>
            <textarea
              rows={3}
              required
              value={founderInfo}
              onChange={(e) => setFounderInfo(e.target.value)}
              className="w-full rounded-xl border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.common.contactEmail}
              </label>
              <Input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                {t.admin.arenaLocationLabel}
              </label>
              <Input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-foreground">
                {t.admin.teamMembersLabel}
              </p>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() =>
                  setTeamMembers((prev) => [
                    ...prev,
                    { name: "", role: "", city: "" },
                  ])
                }
                className="gap-1 bg-white"
              >
                <Plus className="size-3" />
                {t.admin.addMember}
              </Button>
            </div>
            {teamMembers.map((member, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]"
              >
                <Input
                  placeholder="Name"
                  value={member.name}
                  onChange={(e) =>
                    setTeamMembers((prev) =>
                      prev.map((m, i) =>
                        i === idx ? { ...m, name: e.target.value } : m
                      )
                    )
                  }
                  className="h-8 bg-white text-xs"
                />
                <Input
                  placeholder="Role"
                  value={member.role}
                  onChange={(e) =>
                    setTeamMembers((prev) =>
                      prev.map((m, i) =>
                        i === idx ? { ...m, role: e.target.value } : m
                      )
                    )
                  }
                  className="h-8 bg-white text-xs"
                />
                <Input
                  placeholder="City"
                  value={member.city}
                  onChange={(e) =>
                    setTeamMembers((prev) =>
                      prev.map((m, i) =>
                        i === idx ? { ...m, city: e.target.value } : m
                      )
                    )
                  }
                  className="h-8 bg-white text-xs"
                />
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  onClick={() =>
                    setTeamMembers((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 className="size-3.5 text-status-live" />
                </Button>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-foreground">
                {t.admin.milestonesLabel}
              </p>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() =>
                  setMilestones((prev) => [
                    ...prev,
                    { year: "", title: "", detail: "" },
                  ])
                }
                className="gap-1 bg-white"
              >
                <Plus className="size-3" />
                {t.admin.addMilestone}
              </Button>
            </div>
            {milestones.map((ms, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 sm:grid-cols-[90px_1fr_1.5fr_auto]"
              >
                <Input
                  placeholder="Year"
                  value={ms.year}
                  onChange={(e) =>
                    setMilestones((prev) =>
                      prev.map((m, i) =>
                        i === idx ? { ...m, year: e.target.value } : m
                      )
                    )
                  }
                  className="h-8 bg-white text-xs"
                />
                <Input
                  placeholder="Title"
                  value={ms.title}
                  onChange={(e) =>
                    setMilestones((prev) =>
                      prev.map((m, i) =>
                        i === idx ? { ...m, title: e.target.value } : m
                      )
                    )
                  }
                  className="h-8 bg-white text-xs"
                />
                <Input
                  placeholder="Details"
                  value={ms.detail}
                  onChange={(e) =>
                    setMilestones((prev) =>
                      prev.map((m, i) =>
                        i === idx ? { ...m, detail: e.target.value } : m
                      )
                    )
                  }
                  className="h-8 bg-white text-xs"
                />
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  onClick={() =>
                    setMilestones((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 className="size-3.5 text-status-live" />
                </Button>
              </div>
            ))}
          </div>

          <Button type="submit" disabled={saving} className="gap-1.5">
            {saving && <Loader2 className="size-3.5 animate-spin" />}
            {t.admin.saveAboutInfo}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
