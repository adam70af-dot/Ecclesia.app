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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          author_id: string | null
          category: Database["public"]["Enums"]["announcement_category"]
          church_id: string | null
          city: string
          contact_info: string | null
          created_at: string | null
          description: string
          id: string
          is_active: boolean | null
          title: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          category: Database["public"]["Enums"]["announcement_category"]
          church_id?: string | null
          city: string
          contact_info?: string | null
          created_at?: string | null
          description: string
          id?: string
          is_active?: boolean | null
          title: string
        }
        Update: {
          author_id?: string | null
          category?: Database["public"]["Enums"]["announcement_category"]
          church_id?: string | null
          city?: string
          contact_info?: string | null
          created_at?: string | null
          description?: string
          id?: string
          is_active?: boolean | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      bible_verses: {
        Row: {
          book: string
          category: string | null
          chapter: number
          created_at: string | null
          id: string
          text: string
          translation: string
          verse: number
        }
        ComputedFields: never
        Insert: {
          book: string
          category?: string | null
          chapter: number
          created_at?: string | null
          id?: string
          text: string
          translation?: string
          verse: number
        }
        Update: {
          book?: string
          category?: string | null
          chapter?: number
          created_at?: string | null
          id?: string
          text?: string
          translation?: string
          verse?: number
        }
        Relationships: []
      }
      chat_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations: {
        Row: {
          context_id: string
          context_type: string
          created_at: string
          id: string
          initiated_by: string
          last_message_at: string
          participant_one_id: string
          participant_two_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          context_id: string
          context_type: string
          created_at?: string
          id?: string
          initiated_by: string
          last_message_at?: string
          participant_one_id: string
          participant_two_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          context_id?: string
          context_type?: string
          created_at?: string
          id?: string
          initiated_by?: string
          last_message_at?: string
          participant_one_id?: string
          participant_two_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_conversations_initiated_by_fkey"
            columns: ["initiated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_participant_one_id_fkey"
            columns: ["participant_one_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_conversations_participant_two_id_fkey"
            columns: ["participant_two_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          client_message_id: string
          content: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          client_message_id: string
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          client_message_id?: string
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_moderation_access_log: {
        Row: {
          accessed_at: string
          id: string
          moderator_id: string
          report_id: string
        }
        ComputedFields: never
        Insert: {
          accessed_at?: string
          id?: string
          moderator_id: string
          report_id: string
        }
        Update: {
          accessed_at?: string
          id?: string
          moderator_id?: string
          report_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_moderation_access_log_moderator_id_fkey"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_moderation_access_log_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "chat_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_preferences: {
        Row: {
          consent_version: string | null
          consented_at: string | null
          messaging_enabled: boolean
          suspended_until: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consent_version?: string | null
          consented_at?: string | null
          messaging_enabled?: boolean
          suspended_until?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          consent_version?: string | null
          consented_at?: string | null
          messaging_enabled?: boolean
          suspended_until?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reports: {
        Row: {
          conversation_id: string
          created_at: string
          details: string | null
          id: string
          message_id: string
          reason: string
          reporter_id: string
          resolution: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          details?: string | null
          id?: string
          message_id: string
          reason: string
          reporter_id: string
          resolution?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          details?: string | null
          id?: string
          message_id?: string
          reason?: string
          reporter_id?: string
          resolution?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_reports_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_reports_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_trusted_contacts: {
        Row: {
          created_at: string
          participant_one_id: string
          participant_two_id: string
          requested_by: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          participant_one_id: string
          participant_two_id: string
          requested_by: string
          status: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          participant_one_id?: string
          participant_two_id?: string
          requested_by?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_trusted_contacts_participant_one_id_fkey"
            columns: ["participant_one_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_trusted_contacts_participant_two_id_fkey"
            columns: ["participant_two_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_trusted_contacts_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      church_members: {
        Row: {
          church_id: string
          id: string
          joined_at: string | null
          role: Database["public"]["Enums"]["church_member_role"] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          church_id: string
          id?: string
          joined_at?: string | null
          role?: Database["public"]["Enums"]["church_member_role"] | null
          user_id: string
        }
        Update: {
          church_id?: string
          id?: string
          joined_at?: string | null
          role?: Database["public"]["Enums"]["church_member_role"] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "church_members_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "church_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      church_memberships: {
        Row: {
          church_id: string
          church_role: string
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string | null
          id: string
          is_primary: boolean | null
          leader_role: string | null
          role_in_church: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          church_id: string
          church_role?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          leader_role?: string | null
          role_in_church?: string
          status?: string
          user_id: string
        }
        Update: {
          church_id?: string
          church_role?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          leader_role?: string | null
          role_in_church?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "church_memberships_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      church_team_members: {
        Row: {
          church_id: string | null
          created_at: string | null
          id: string
          role: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string | null
          id?: string
          role?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          church_id?: string | null
          created_at?: string | null
          id?: string
          role?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "church_team_members_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      churches: {
        Row: {
          address: string | null
          city: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          denomination: string | null
          denominations: string | null
          description: string | null
          district: string | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          max_leader_seats: number | null
          name: string
          plan_tier: string | null
          website: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          denomination?: string | null
          denominations?: string | null
          description?: string | null
          district?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          max_leader_seats?: number | null
          name: string
          plan_tier?: string | null
          website?: string | null
          website_url?: string | null
        }
        Update: {
          address?: string | null
          city?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          denomination?: string | null
          denominations?: string | null
          description?: string | null
          district?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          max_leader_seats?: number | null
          name?: string
          plan_tier?: string | null
          website?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      coloring_pages: {
        Row: {
          created_at: string
          description: string | null
          difficulty: string
          file_path: string
          file_type: string
          id: string
          is_active: boolean
          paper_size: string
          print_file_path: string | null
          release_date: string
          story_key: string
          suggested_colors: string[]
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          difficulty: string
          file_path: string
          file_type: string
          id?: string
          is_active?: boolean
          paper_size?: string
          print_file_path?: string | null
          release_date?: string
          story_key: string
          suggested_colors?: string[]
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          difficulty?: string
          file_path?: string
          file_type?: string
          id?: string
          is_active?: boolean
          paper_size?: string
          print_file_path?: string | null
          release_date?: string
          story_key?: string
          suggested_colors?: string[]
          title?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          address: string | null
          category: string
          church_id: string | null
          city: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string | null
          event_date: string
          has_translation: boolean | null
          id: string
          image_url: string | null
          language_code: string | null
          main_language: string | null
          title: string
          translation_languages: string[] | null
          visibility: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: string
          church_id?: string | null
          city?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          event_date: string
          has_translation?: boolean | null
          id?: string
          image_url?: string | null
          language_code?: string | null
          main_language?: string | null
          title: string
          translation_languages?: string[] | null
          visibility?: string | null
        }
        Update: {
          address?: string | null
          category?: string
          church_id?: string | null
          city?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          event_date?: string
          has_translation?: boolean | null
          id?: string
          image_url?: string | null
          language_code?: string | null
          main_language?: string | null
          title?: string
          translation_languages?: string[] | null
          visibility?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      help_items: {
        Row: {
          category: string
          city: string
          contact_info: string | null
          created_at: string
          description: string
          id: string
          language_code: string | null
          status: string
          title: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          city: string
          contact_info?: string | null
          created_at?: string
          description: string
          id?: string
          language_code?: string | null
          status?: string
          title: string
          type?: string
          user_id?: string | null
        }
        Update: {
          category?: string
          city?: string
          contact_info?: string | null
          created_at?: string
          description?: string
          id?: string
          language_code?: string | null
          status?: string
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      kids_artworks: {
        Row: {
          artwork_data: string
          coloring_page_id: string | null
          created_at: string
          id: string
          is_public: boolean
          kids_profile_id: string
          parent_id: string
          public_approved_at: string | null
          public_approved_by: string | null
          public_child_age: number | null
          public_child_name: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          artwork_data: string
          coloring_page_id?: string | null
          created_at?: string
          id?: string
          is_public?: boolean
          kids_profile_id: string
          parent_id: string
          public_approved_at?: string | null
          public_approved_by?: string | null
          public_child_age?: number | null
          public_child_name?: string | null
          title?: string
        }
        Update: {
          artwork_data?: string
          coloring_page_id?: string | null
          created_at?: string
          id?: string
          is_public?: boolean
          kids_profile_id?: string
          parent_id?: string
          public_approved_at?: string | null
          public_approved_by?: string | null
          public_child_age?: number | null
          public_child_name?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "kids_artworks_coloring_page_id_fkey"
            columns: ["coloring_page_id"]
            isOneToOne: false
            referencedRelation: "coloring_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kids_artworks_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kids_artworks_profile_parent_fkey"
            columns: ["kids_profile_id", "parent_id"]
            isOneToOne: false
            referencedRelation: "kids_profiles"
            referencedColumns: ["id", "parent_id"]
          },
          {
            foreignKeyName: "kids_artworks_public_approved_by_fkey"
            columns: ["public_approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      kids_profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          parent_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          parent_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          parent_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kids_profiles_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_rejections: {
        Row: {
          created_at: string
          moderator_id: string | null
          note: string | null
          prayer_id: string
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          moderator_id?: string | null
          note?: string | null
          prayer_id: string
          reason: string
        }
        Update: {
          created_at?: string
          moderator_id?: string | null
          note?: string | null
          prayer_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "prayer_rejections_prayer_id_fkey"
            columns: ["prayer_id"]
            isOneToOne: true
            referencedRelation: "prayers"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_requests: {
        Row: {
          author_id: string | null
          church_id: string | null
          content: string
          created_at: string | null
          expires_at: string | null
          id: string
          is_anonymous: boolean | null
          is_public: boolean | null
          language_code: string | null
          status: Database["public"]["Enums"]["moderation_status"] | null
          support_count: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          church_id?: string | null
          content: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_anonymous?: boolean | null
          is_public?: boolean | null
          language_code?: string | null
          status?: Database["public"]["Enums"]["moderation_status"] | null
          support_count?: number | null
          title: string
        }
        Update: {
          author_id?: string | null
          church_id?: string | null
          content?: string
          created_at?: string | null
          expires_at?: string | null
          id?: string
          is_anonymous?: boolean | null
          is_public?: boolean | null
          language_code?: string | null
          status?: Database["public"]["Enums"]["moderation_status"] | null
          support_count?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "prayer_requests_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prayer_requests_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      prayer_supports: {
        Row: {
          created_at: string | null
          id: string
          prayer_id: string | null
          prayer_request_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          prayer_id?: string | null
          prayer_request_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          prayer_id?: string | null
          prayer_request_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prayer_supports_prayer_id_fkey"
            columns: ["prayer_id"]
            isOneToOne: false
            referencedRelation: "prayers"
            referencedColumns: ["id"]
          },
        ]
      }
      prayers: {
        Row: {
          author_name: string
          church_id: string | null
          content: string
          created_at: string
          expires_at: string | null
          id: string
          is_anonymous: boolean
          is_approved: boolean
          is_public: boolean | null
          language_code: string
          prayer_count: number
          status: string | null
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          church_id?: string | null
          content: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_anonymous?: boolean
          is_approved?: boolean
          is_public?: boolean | null
          language_code?: string
          prayer_count?: number
          status?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          author_name?: string
          church_id?: string | null
          content?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_anonymous?: boolean
          is_approved?: boolean
          is_public?: boolean | null
          language_code?: string
          prayer_count?: number
          status?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          accepted_privacy_at: string | null
          accepted_terms_at: string | null
          allow_birthday_wishes: boolean | null
          avatar_url: string | null
          baptism_date: string | null
          bio: string | null
          birth_date: string | null
          church_id: string | null
          city: string | null
          created_at: string | null
          display_name: string | null
          email: string | null
          first_name: string | null
          home_church_id: string | null
          id: string
          is_super_admin: boolean | null
          is_verified: boolean | null
          is_verified_member: boolean | null
          last_name: string | null
          preferred_language: string | null
          role: Database["public"]["Enums"]["user_role"] | null
          show_anniversaries_in_church: boolean | null
          show_birthday_in_church: boolean | null
          terms_version: string | null
          updated_at: string | null
          wedding_date: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_privacy_at?: string | null
          accepted_terms_at?: string | null
          allow_birthday_wishes?: boolean | null
          avatar_url?: string | null
          baptism_date?: string | null
          bio?: string | null
          birth_date?: string | null
          church_id?: string | null
          city?: string | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          home_church_id?: string | null
          id: string
          is_super_admin?: boolean | null
          is_verified?: boolean | null
          is_verified_member?: boolean | null
          last_name?: string | null
          preferred_language?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          show_anniversaries_in_church?: boolean | null
          show_birthday_in_church?: boolean | null
          terms_version?: string | null
          updated_at?: string | null
          wedding_date?: string | null
        }
        Update: {
          accepted_privacy_at?: string | null
          accepted_terms_at?: string | null
          allow_birthday_wishes?: boolean | null
          avatar_url?: string | null
          baptism_date?: string | null
          bio?: string | null
          birth_date?: string | null
          church_id?: string | null
          city?: string | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          home_church_id?: string | null
          id?: string
          is_super_admin?: boolean | null
          is_verified?: boolean | null
          is_verified_member?: boolean | null
          last_name?: string | null
          preferred_language?: string | null
          role?: Database["public"]["Enums"]["user_role"] | null
          show_anniversaries_in_church?: boolean | null
          show_birthday_in_church?: boolean | null
          terms_version?: string | null
          updated_at?: string | null
          wedding_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_profiles_home_church"
            columns: ["home_church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      small_groups: {
        Row: {
          category: string
          church_id: string | null
          city: string
          contact_info: string
          created_at: string | null
          description: string
          id: string
          language_code: string | null
          location: string | null
          meeting_time: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          church_id?: string | null
          city: string
          contact_info: string
          created_at?: string | null
          description: string
          id?: string
          language_code?: string | null
          location?: string | null
          meeting_time?: string | null
          name: string
        }
        Update: {
          category?: string
          church_id?: string | null
          city?: string
          contact_info?: string
          created_at?: string | null
          description?: string
          id?: string
          language_code?: string | null
          location?: string | null
          meeting_time?: string | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "small_groups_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      social_media_posts: {
        Row: {
          church_id: string | null
          content_fb: string
          content_ig: string
          created_at: string | null
          created_by: string | null
          event_id: string | null
          facebook_content: string | null
          hashtags: string | null
          id: string
          image_url: string | null
          instagram_content: string | null
          post_type: string
          published_at: string | null
          source_content: string | null
          source_date: string | null
          source_event_id: string | null
          source_title: string | null
          source_type: string | null
          status: string
          suggested_image_text: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          content_fb: string
          content_ig: string
          created_at?: string | null
          created_by?: string | null
          event_id?: string | null
          facebook_content?: string | null
          hashtags?: string | null
          id?: string
          image_url?: string | null
          instagram_content?: string | null
          post_type?: string
          published_at?: string | null
          source_content?: string | null
          source_date?: string | null
          source_event_id?: string | null
          source_title?: string | null
          source_type?: string | null
          status?: string
          suggested_image_text?: string | null
          title?: string | null
        }
        Update: {
          church_id?: string | null
          content_fb?: string
          content_ig?: string
          created_at?: string | null
          created_by?: string | null
          event_id?: string | null
          facebook_content?: string | null
          hashtags?: string | null
          id?: string
          image_url?: string | null
          instagram_content?: string | null
          post_type?: string
          published_at?: string | null
          source_content?: string | null
          source_date?: string | null
          source_event_id?: string | null
          source_title?: string | null
          source_type?: string | null
          status?: string
          suggested_image_text?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "social_media_posts_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      social_posts_queue: {
        Row: {
          ai_generated_caption: string
          ai_generated_hashtags: string | null
          approved_by: string | null
          church_id: string
          created_at: string | null
          id: string
          original_media_url: string | null
          scheduled_for: string | null
          sermon_title: string | null
          status: Database["public"]["Enums"]["social_post_status"] | null
          suggested_platform: string | null
        }
        ComputedFields: never
        Insert: {
          ai_generated_caption: string
          ai_generated_hashtags?: string | null
          approved_by?: string | null
          church_id: string
          created_at?: string | null
          id?: string
          original_media_url?: string | null
          scheduled_for?: string | null
          sermon_title?: string | null
          status?: Database["public"]["Enums"]["social_post_status"] | null
          suggested_platform?: string | null
        }
        Update: {
          ai_generated_caption?: string
          ai_generated_hashtags?: string | null
          approved_by?: string | null
          church_id?: string
          created_at?: string | null
          id?: string
          original_media_url?: string | null
          scheduled_for?: string | null
          sermon_title?: string | null
          status?: Database["public"]["Enums"]["social_post_status"] | null
          suggested_platform?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "social_posts_queue_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "social_posts_queue_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_trusted_contact: {
        Args: { target_conversation_id: string }
        Returns: undefined
      }
      approve_church_leader: {
        Args: {
          target_church_id: string
          target_leader_role: string
          target_membership_id: string
        }
        Returns: undefined
      }
      approve_church_membership: {
        Args: {
          approved_status?: string
          target_church_id?: string
          target_membership_id: string
        }
        Returns: Json
      }
      block_chat_user: { Args: { target_user_id: string }; Returns: undefined }
      can_manage_church_social_media: {
        Args: { target_church_id: string }
        Returns: boolean
      }
      can_moderate_unrejected_prayer: {
        Args: { target_prayer_id: string }
        Returns: boolean
      }
      chat_report_queue_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      confirm_church_membership: {
        Args: { membership_id: string }
        Returns: undefined
      }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      demote_church_leader: {
        Args: { target_church_id: string; target_membership_id: string }
        Returns: undefined
      }
      get_church_approved_members: {
        Args: { target_church_id: string }
        Returns: {
          church_role: string
          display_name: string
          email: string
          id: string
          status: string
          user_id: string
        }[]
      }
      get_church_leader_seat_usage: {
        Args: { target_church_id: string }
        Returns: {
          max_seats: number
          used_seats: number
        }[]
      }
      get_church_membership_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          church_id: string
          church_name: string
          city: string
          first_name: string
          last_name: string
          member_id: string
          membership_id: string
          status: string
        }[]
      }
      get_church_pending_members: {
        Args: { target_church_id: string }
        Returns: {
          created_at: string
          email: string
          full_name: string
          membership_id: string
          role: string
          status: string
          user_id: string
        }[]
      }
      get_church_team_roster: {
        Args: { target_church_id: string }
        Returns: {
          church_role: string
          display_name: string
          email: string
          id: string
          is_primary: boolean
          joined_at: string
          leader_role: string
          status: string
          user_id: string
        }[]
      }
      get_contactable_prayer_ids: {
        Args: { prayer_ids: string[] }
        Returns: {
          prayer_id: string
        }[]
      }
      get_my_prayer_ids: {
        Args: Record<PropertyKey, never>
        Returns: {
          prayer_id: string
        }[]
      }
      get_my_prayer_rejections: {
        Args: Record<PropertyKey, never>
        Returns: {
          note: string
          prayer_id: string
          reason: string
        }[]
      }
      get_my_prayers: {
        Args: Record<PropertyKey, never>
        Returns: {
          author_name: string
          church_id: string
          content: string
          created_at: string
          expires_at: string
          id: string
          is_anonymous: boolean
          is_approved: boolean
          is_public: boolean
          language_code: string
          prayer_count: number
          status: string
          title: string
        }[]
      }
      get_upcoming_church_anniversaries: {
        Args: { target_church_id: string }
        Returns: {
          allow_wishes: boolean
          email: string
          first_name: string
          last_name: string
          member_id: string
          occasion: string
          occasion_date: string
        }[]
      }
      increment_prayer_count: {
        Args: { prayer_id: string }
        Returns: undefined
      }
      is_approved_church_member: {
        Args: { target_church_id: string }
        Returns: boolean
      }
      is_church_admin: { Args: { target_church_id: string }; Returns: boolean }
      is_church_manager: {
        Args: { target_church_id: string }
        Returns: boolean
      }
      is_church_prayer_moderator: {
        Args: { target_church_id: string }
        Returns: boolean
      }
      list_chat_messages: {
        Args: { target_conversation_id: string }
        Returns: {
          content: string
          created_at: string
          id: string
          read_at: string
          sender_id: string
        }[]
      }
      list_chat_reports_for_moderation: {
        Args: Record<PropertyKey, never>
        Returns: {
          context_title: string
          context_type: string
          conversation_id: string
          created_at: string
          details: string
          message_content: string
          message_id: string
          reason: string
          report_id: string
          reporter_id: string
          reporter_name: string
          target_name: string
          target_user_id: string
        }[]
      }
      list_my_chat_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          context_id: string
          context_title: string
          context_type: string
          conversation_id: string
          initiated_by: string
          last_message: string
          last_message_at: string
          partner_id: string
          partner_is_anonymous: boolean
          partner_name: string
          status: string
          unread_count: number
        }[]
      }
      list_pending_public_prayers: {
        Args: Record<PropertyKey, never>
        Returns: {
          author_name: string
          content: string
          id: string
          is_anonymous: boolean
          title: string
        }[]
      }
      lock_chat_trust_partner: {
        Args: { require_active: boolean; target_conversation_id: string }
        Returns: string
      }
      manage_own_prayer: {
        Args: { action: string; target_prayer_id: string }
        Returns: {
          updated_expires_at: string
          updated_status: string
        }[]
      }
      mark_chat_conversation_read: {
        Args: { target_conversation_id: string }
        Returns: undefined
      }
      moderate_public_prayer: {
        Args: { approve: boolean; target_prayer_id: string }
        Returns: undefined
      }
      publish_church_social_media_post: {
        Args: { target_post_id: string }
        Returns: string
      }
      publish_kids_artwork: {
        Args: {
          p_artwork_data: string
          p_coloring_page_id: string
          p_kids_profile_id: string
          p_parent_consent?: boolean
          p_public_child_age?: number
          p_public_child_name?: string
          p_title: string
        }
        Returns: {
          artwork_data: string
          coloring_page_id: string | null
          created_at: string
          id: string
          is_public: boolean
          kids_profile_id: string
          parent_id: string
          public_approved_at: string | null
          public_approved_by: string | null
          public_child_age: number | null
          public_child_name: string | null
          title: string
        }
        SetofOptions: {
          from: "*"
          to: "kids_artworks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reject_church_membership: {
        Args: { target_church_id: string; target_membership_id: string }
        Returns: undefined
      }
      reject_public_prayer: {
        Args: {
          rejection_note?: string
          rejection_reason: string
          target_prayer_id: string
        }
        Returns: undefined
      }
      remove_trusted_contact: {
        Args: { target_conversation_id: string }
        Returns: undefined
      }
      report_chat_message: {
        Args: {
          report_details?: string
          report_reason: string
          target_message_id: string
        }
        Returns: string
      }
      request_trusted_contact: {
        Args: { target_conversation_id: string }
        Returns: undefined
      }
      resolve_chat_report: {
        Args: {
          pause_hours?: number
          resolution: string
          review_note?: string
          target_report_id: string
        }
        Returns: undefined
      }
      respond_to_chat_request: {
        Args: { accept_request: boolean; target_conversation_id: string }
        Returns: undefined
      }
      send_chat_message: {
        Args: {
          client_message_id: string
          content: string
          target_conversation_id: string
        }
        Returns: string
      }
      send_context_chat_message: {
        Args: {
          client_message_id: string
          content: string
          context_id: string
          context_type: string
        }
        Returns: string
      }
      set_chat_messaging_enabled: {
        Args: { consent_version?: string; enabled: boolean }
        Returns: undefined
      }
      set_primary_church_membership: {
        Args: { membership_id: string }
        Returns: undefined
      }
      unblock_chat_user: {
        Args: { target_user_id: string }
        Returns: undefined
      }
      update_church_leader_role: {
        Args: {
          target_church_id: string
          target_leader_role: string
          target_membership_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      announcement_category:
        | "giveaway"
        | "help_needed"
        | "housing"
        | "services"
        | "other"
      church_member_role: "member" | "leader" | "admin"
      event_visibility: "private" | "public"
      moderation_status: "pending" | "approved" | "rejected"
      social_post_status:
        | "draft"
        | "pending_approval"
        | "published"
        | "rejected"
      user_role:
        | "user"
        | "church_leader"
        | "church_admin"
        | "super_admin"
        | "leader"
        | "member"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      announcement_category: [
        "giveaway",
        "help_needed",
        "housing",
        "services",
        "other",
      ],
      church_member_role: ["member", "leader", "admin"],
      event_visibility: ["private", "public"],
      moderation_status: ["pending", "approved", "rejected"],
      social_post_status: [
        "draft",
        "pending_approval",
        "published",
        "rejected",
      ],
      user_role: [
        "user",
        "church_leader",
        "church_admin",
        "super_admin",
        "leader",
        "member",
      ],
    },
  },
} as const
