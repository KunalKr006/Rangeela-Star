"use client"

import { useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import type { MatchEventRow, MatchRow } from "@/types/database"

interface UseRealtimeMatchesOptions {
  matchId?: string
  enabled?: boolean
  onMatchChange?: (eventType: "INSERT" | "UPDATE" | "DELETE", row: MatchRow) => void
  onMatchEventInsert?: (eventRow: MatchEventRow) => void
}

export function useRealtimeMatches({
  matchId,
  enabled = true,
  onMatchChange,
  onMatchEventInsert,
}: UseRealtimeMatchesOptions) {
  const matchCbRef = useRef(onMatchChange)
  const eventCbRef = useRef(onMatchEventInsert)

  useEffect(() => {
    matchCbRef.current = onMatchChange
  }, [onMatchChange])

  useEffect(() => {
    eventCbRef.current = onMatchEventInsert
  }, [onMatchEventInsert])

  useEffect(() => {
    if (!enabled) return
    const supabase = createClient()
    if (!supabase) return

    const channelName = matchId
      ? `realtime-match-${matchId}`
      : "realtime-matches-feed"

    const channel = supabase.channel(channelName).on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "matches",
        ...(matchId ? { filter: `id=eq.${matchId}` } : {}),
      },
      (payload) => {
        const eventType = payload.eventType as "INSERT" | "UPDATE" | "DELETE"
        const row = (
          eventType === "DELETE" ? payload.old : payload.new
        ) as MatchRow | undefined
        if (row?.id) {
          matchCbRef.current?.(eventType, row)
        }
      }
    )

    if (matchId) {
      channel.on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "match_events",
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          const eventRow = payload.new as MatchEventRow | undefined
          if (eventRow?.id) {
            eventCbRef.current?.(eventRow)
          }
        }
      )
    }

    channel.subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [matchId, enabled])
}
