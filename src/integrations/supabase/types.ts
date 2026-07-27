export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          ministry_id: string | null
          send_whatsapp: boolean
          title: string
          updated_at: string
          whatsapp_sent_at: string | null
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          ministry_id?: string | null
          send_whatsapp?: boolean
          title: string
          updated_at?: string
          whatsapp_sent_at?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          ministry_id?: string | null
          send_whatsapp?: boolean
          title?: string
          updated_at?: string
          whatsapp_sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "announcements_ministry_id_fkey"
            columns: ["ministry_id"]
            isOneToOne: false
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      availability: {
        Row: {
          blocked_dates: string[]
          id: string
          notes: string | null
          updated_at: string
          user_id: string
          weekdays: number[]
        }
        Insert: {
          blocked_dates?: string[]
          id?: string
          notes?: string | null
          updated_at?: string
          user_id: string
          weekdays?: number[]
        }
        Update: {
          blocked_dates?: string[]
          id?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
          weekdays?: number[]
        }
        Relationships: []
      }
      events: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string | null
          event_type: string
          id: string
          location: string | null
          starts_at: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          event_type?: string
          id?: string
          location?: string | null
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          event_type?: string
          id?: string
          location?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      live_sessions: {
        Row: {
          current_key: string | null
          current_song_id: string | null
          event_id: string
          is_active: boolean
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          current_key?: string | null
          current_song_id?: string | null
          event_id: string
          is_active?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          current_key?: string | null
          current_song_id?: string | null
          event_id?: string
          is_active?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "live_sessions_current_song_id_fkey"
            columns: ["current_song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          from_user: string
          id: string
          read_at: string | null
          to_user: string
        }
        Insert: {
          content: string
          created_at?: string
          from_user: string
          id?: string
          read_at?: string | null
          to_user: string
        }
        Update: {
          content?: string
          created_at?: string
          from_user?: string
          id?: string
          read_at?: string | null
          to_user?: string
        }
        Relationships: []
      }
      ministries: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          emoji: string | null
          id: string
          leader_id: string | null
          message_template: string | null
          name: string
          slug: string
          wa_message_template: string | null
          whatsapp_template_lang: string
          whatsapp_template_name: string | null
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          leader_id?: string | null
          message_template?: string | null
          name: string
          slug: string
          wa_message_template?: string | null
          whatsapp_template_lang?: string
          whatsapp_template_name?: string | null
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          emoji?: string | null
          id?: string
          leader_id?: string | null
          message_template?: string | null
          name?: string
          slug?: string
          wa_message_template?: string | null
          whatsapp_template_lang?: string
          whatsapp_template_name?: string | null
        }
        Relationships: []
      }
      ministry_members: {
        Row: {
          id: string
          is_fixed: boolean
          joined_at: string
          ministry_id: string
          position_id: string | null
          role_in_ministry: string | null
          user_id: string
        }
        Insert: {
          id?: string
          is_fixed?: boolean
          joined_at?: string
          ministry_id: string
          position_id?: string | null
          role_in_ministry?: string | null
          user_id: string
        }
        Update: {
          id?: string
          is_fixed?: boolean
          joined_at?: string
          ministry_id?: string
          position_id?: string | null
          role_in_ministry?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ministry_members_ministry_id_fkey"
            columns: ["ministry_id"]
            isOneToOne: false
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ministry_members_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "ministry_positions"
            referencedColumns: ["id"]
          },
        ]
      }
      ministry_positions: {
        Row: {
          created_at: string
          description: string | null
          id: string
          ministry_id: string
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          ministry_id: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          ministry_id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ministry_positions_ministry_id_fkey"
            columns: ["ministry_id"]
            isOneToOne: false
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          birth_date: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          birth_date?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          phone?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          birth_date?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      schedule_assignments: {
        Row: {
          confirm_token: string
          created_at: string
          id: string
          notes: string | null
          position_id: string | null
          responded_at: string | null
          role_in_schedule: string | null
          schedule_id: string
          status: Database["public"]["Enums"]["assignment_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          confirm_token?: string
          created_at?: string
          id?: string
          notes?: string | null
          position_id?: string | null
          responded_at?: string | null
          role_in_schedule?: string | null
          schedule_id: string
          status?: Database["public"]["Enums"]["assignment_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          confirm_token?: string
          created_at?: string
          id?: string
          notes?: string | null
          position_id?: string | null
          responded_at?: string | null
          role_in_schedule?: string | null
          schedule_id?: string
          status?: Database["public"]["Enums"]["assignment_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_assignments_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "ministry_positions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_assignments_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_required_positions: {
        Row: {
          created_at: string
          id: string
          position_id: string
          quantity: number
          schedule_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          position_id: string
          quantity?: number
          schedule_id: string
        }
        Update: {
          created_at?: string
          id?: string
          position_id?: string
          quantity?: number
          schedule_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_required_positions_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "ministry_positions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_required_positions_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      schedules: {
        Row: {
          created_at: string
          created_by: string | null
          event_id: string
          id: string
          ministry_id: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          event_id: string
          id?: string
          ministry_id: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_id?: string
          id?: string
          ministry_id?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedules_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_ministry_id_fkey"
            columns: ["ministry_id"]
            isOneToOne: false
            referencedRelation: "ministries"
            referencedColumns: ["id"]
          },
        ]
      }
      setlist_songs: {
        Row: {
          created_at: string
          id: string
          key_override: string | null
          notes: string | null
          position: number
          setlist_id: string
          song_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          key_override?: string | null
          notes?: string | null
          position?: number
          setlist_id: string
          song_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_override?: string | null
          notes?: string | null
          position?: number
          setlist_id?: string
          song_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "setlist_songs_setlist_id_fkey"
            columns: ["setlist_id"]
            isOneToOne: false
            referencedRelation: "setlists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "setlist_songs_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      setlists: {
        Row: {
          created_at: string
          created_by: string | null
          event_id: string
          id: string
          name: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          event_id: string
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_id?: string
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "setlists_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      songs: {
        Row: {
          amazon_music_url: string | null
          apple_music_url: string | null
          artist: string | null
          bpm: number | null
          chords: string | null
          cover_url: string | null
          created_at: string
          created_by: string | null
          deezer_url: string | null
          duration_seconds: number | null
          id: string
          lyrics: string | null
          lyrics_url: string | null
          notes: string | null
          original_key: string | null
          spotify_url: string | null
          tags: string[] | null
          title: string
          updated_at: string
          youtube_music_url: string | null
          youtube_url: string | null
        }
        Insert: {
          amazon_music_url?: string | null
          apple_music_url?: string | null
          artist?: string | null
          bpm?: number | null
          chords?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          deezer_url?: string | null
          duration_seconds?: number | null
          id?: string
          lyrics?: string | null
          lyrics_url?: string | null
          notes?: string | null
          original_key?: string | null
          spotify_url?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
          youtube_music_url?: string | null
          youtube_url?: string | null
        }
        Update: {
          amazon_music_url?: string | null
          apple_music_url?: string | null
          artist?: string | null
          bpm?: number | null
          chords?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          deezer_url?: string | null
          duration_seconds?: number | null
          id?: string
          lyrics?: string | null
          lyrics_url?: string | null
          notes?: string | null
          original_key?: string | null
          spotify_url?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          youtube_music_url?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          body: string
          created_at: string
          error: string | null
          id: string
          provider_message_id: string | null
          related_announcement_id: string | null
          related_assignment_id: string | null
          status: string
          to_phone: string
          user_id: string | null
        }
        Insert: {
          body: string
          created_at?: string
          error?: string | null
          id?: string
          provider_message_id?: string | null
          related_announcement_id?: string | null
          related_assignment_id?: string | null
          status?: string
          to_phone: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          error?: string | null
          id?: string
          provider_message_id?: string | null
          related_announcement_id?: string | null
          related_assignment_id?: string | null
          status?: string
          to_phone?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_related_announcement_id_fkey"
            columns: ["related_announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_related_assignment_id_fkey"
            columns: ["related_assignment_id"]
            isOneToOne: false
            referencedRelation: "schedule_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      profiles_basic: {
        Row: {
          avatar_url: string | null
          full_name: string | null
          id: string | null
        }
        Insert: {
          avatar_url?: string | null
          full_name?: string | null
          id?: string | null
        }
        Update: {
          avatar_url?: string | null
          full_name?: string | null
          id?: string | null
        }
        Relationships: []
      }
      volunteer_service_stats: {
        Row: {
          full_name: string | null
          last_served_at: string | null
          served_count: number | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      get_primary_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
    }
    Enums: {
      app_role: "admin" | "lider" | "voluntario"
      assignment_status: "convocado" | "confirmado" | "recusado" | "substituido"
      ministry_slug:
        | "louvor"
        | "midia"
        | "infantil"
        | "recepcao"
        | "intercessao"
        | "acolhimento"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "lider", "voluntario"],
      assignment_status: ["convocado", "confirmado", "recusado", "substituido"],
      ministry_slug: [
        "louvor",
        "midia",
        "infantil",
        "recepcao",
        "intercessao",
        "acolhimento",
      ],
    },
  },
} as const
