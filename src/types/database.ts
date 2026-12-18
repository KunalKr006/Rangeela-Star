export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type UserRole = "user" | "organizer" | "admin"
export type TournamentStatus = "upcoming" | "ongoing" | "completed"
export type RegistrationStatus = "open" | "closed" | "full"
export type MatchStatus = "upcoming" | "live" | "completed"
export type MatchEventType = "goal" | "card"
export type MediaType = "text" | "photo" | "video"
export type ReportStatus = "pending" | "resolved" | "dismissed"

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          username: string | null
          avatar_url: string | null
          cover_url: string | null
          bio: string | null
          location: string | null
          role: UserRole
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          username?: string | null
          avatar_url?: string | null
          cover_url?: string | null
          bio?: string | null
          location?: string | null
          role?: UserRole
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          username?: string | null
          avatar_url?: string | null
          cover_url?: string | null
          bio?: string | null
          location?: string | null
          role?: UserRole
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      tournaments: {
        Row: {
          id: string
          name: string
          description: string | null
          poster_url: string | null
          banner_url: string | null
          start_date: string
          end_date: string
          venue: string
          status: TournamentStatus
          registration_status: RegistrationStatus
          entry_fee: number
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          poster_url?: string | null
          banner_url?: string | null
          start_date: string
          end_date: string
          venue: string
          status?: TournamentStatus
          registration_status?: RegistrationStatus
          entry_fee?: number
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          poster_url?: string | null
          banner_url?: string | null
          start_date?: string
          end_date?: string
          venue?: string
          status?: TournamentStatus
          registration_status?: RegistrationStatus
          entry_fee?: number
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournaments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          id: string
          tournament_id: string
          name: string
          logo_url: string | null
          captain_name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tournament_id: string
          name: string
          logo_url?: string | null
          captain_name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tournament_id?: string
          name?: string
          logo_url?: string | null
          captain_name?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          id: string
          tournament_id: string
          team_a_id: string
          team_b_id: string
          match_date: string
          venue: string
          status: MatchStatus
          description: string | null
          score_a: number
          score_b: number
          motm_player: string | null
          stage: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tournament_id: string
          team_a_id: string
          team_b_id: string
          match_date: string
          venue: string
          status?: MatchStatus
          description?: string | null
          score_a?: number
          score_b?: number
          motm_player?: string | null
          stage?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tournament_id?: string
          team_a_id?: string
          team_b_id?: string
          match_date?: string
          venue?: string
          status?: MatchStatus
          description?: string | null
          score_a?: number
          score_b?: number
          motm_player?: string | null
          stage?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_team_a_id_fkey"
            columns: ["team_a_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_team_b_id_fkey"
            columns: ["team_b_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      match_events: {
        Row: {
          id: string
          match_id: string
          team_id: string
          player_name: string
          minute: number
          event_type: MatchEventType
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          match_id: string
          team_id: string
          player_name: string
          minute: number
          event_type: MatchEventType
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          match_id?: string
          team_id?: string
          player_name?: string
          minute?: number
          event_type?: MatchEventType
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_events_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_events_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          id: string
          user_id: string
          tournament_id: string | null
          content: string
          media_url: string | null
          media_type: MediaType
          is_featured: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          tournament_id?: string | null
          content: string
          media_url?: string | null
          media_type?: MediaType
          is_featured?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          tournament_id?: string | null
          content?: string
          media_url?: string | null
          media_type?: MediaType
          is_featured?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          id: string
          post_id: string
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
          created_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_comments: {
        Row: {
          id: string
          post_id: string
          user_id: string
          content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
          content: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          content?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          id: string
          title: string
          body: string
          tournament_id: string | null
          match_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          body: string
          tournament_id?: string | null
          match_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          body?: string
          tournament_id?: string | null
          match_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      reported_posts: {
        Row: {
          id: string
          post_id: string
          reported_by: string
          reason: string
          status: ReportStatus
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          post_id: string
          reported_by: string
          reason: string
          status?: ReportStatus
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          reported_by?: string
          reason?: string
          status?: ReportStatus
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reported_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reported_posts_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_about: {
        Row: {
          id: string
          founder_info: string
          organizing_team_json: Json
          milestones_json: Json
          contact_email: string
          location: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          founder_info: string
          organizing_team_json?: Json
          milestones_json?: Json
          contact_email: string
          location: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          founder_info?: string
          organizing_team_json?: Json
          milestones_json?: Json
          contact_email?: string
          location?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_organizer_or_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]
export type TournamentRow = Database["public"]["Tables"]["tournaments"]["Row"]
export type TeamRow = Database["public"]["Tables"]["teams"]["Row"]
export type MatchRow = Database["public"]["Tables"]["matches"]["Row"]
export type MatchEventRow = Database["public"]["Tables"]["match_events"]["Row"]
export type PostRow = Database["public"]["Tables"]["posts"]["Row"]
export type PostLikeRow = Database["public"]["Tables"]["post_likes"]["Row"]
export type PostCommentRow = Database["public"]["Tables"]["post_comments"]["Row"]
export type AnnouncementRow = Database["public"]["Tables"]["announcements"]["Row"]
export type ReportedPostRow = Database["public"]["Tables"]["reported_posts"]["Row"]
export type SiteAboutRow = Database["public"]["Tables"]["site_about"]["Row"]
