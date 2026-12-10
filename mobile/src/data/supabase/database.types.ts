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
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          business_id: string | null
          business_location_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          new_values: Json | null
          old_values: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          business_id?: string | null
          business_location_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          business_id?: string | null
          business_location_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_values?: Json | null
          old_values?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_business_location_id_fkey"
            columns: ["business_location_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_location_business_fk"
            columns: ["business_location_id", "business_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id", "business_id"]
          },
        ]
      }
      business_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          business_id: string
          can_confirm_pickups: boolean
          can_manage_offers: boolean
          can_manage_reservations: boolean
          can_manage_team: boolean
          can_view_audit_logs: boolean
          can_view_statistics: boolean
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          revoked_at: string | null
          status: Database["public"]["Enums"]["business_invitation_status"]
          token_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          business_id: string
          can_confirm_pickups?: boolean
          can_manage_offers?: boolean
          can_manage_reservations?: boolean
          can_manage_team?: boolean
          can_view_audit_logs?: boolean
          can_view_statistics?: boolean
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["business_invitation_status"]
          token_hash: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          business_id?: string
          can_confirm_pickups?: boolean
          can_manage_offers?: boolean
          can_manage_reservations?: boolean
          can_manage_team?: boolean
          can_view_audit_logs?: boolean
          can_view_statistics?: boolean
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          revoked_at?: string | null
          status?: Database["public"]["Enums"]["business_invitation_status"]
          token_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_invitations_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_invitations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_locations: {
        Row: {
          business_id: string
          city: string
          country_code: string
          created_at: string
          id: string
          is_active: boolean
          location: unknown
          name: string
          phone: string | null
          postal_code: string
          street_address: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          city: string
          country_code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          location: unknown
          name: string
          phone?: string | null
          postal_code: string
          street_address: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          city?: string
          country_code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          location?: unknown
          name?: string
          phone?: string | null
          postal_code?: string
          street_address?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_locations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_members: {
        Row: {
          business_id: string
          can_confirm_pickups: boolean
          can_manage_offers: boolean
          can_manage_reservations: boolean
          can_manage_team: boolean
          can_view_audit_logs: boolean
          can_view_statistics: boolean
          id: string
          is_active: boolean
          joined_at: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["business_member_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          can_confirm_pickups?: boolean
          can_manage_offers?: boolean
          can_manage_reservations?: boolean
          can_manage_team?: boolean
          can_view_audit_logs?: boolean
          can_view_statistics?: boolean
          id?: string
          is_active?: boolean
          joined_at?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["business_member_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          business_id?: string
          can_confirm_pickups?: boolean
          can_manage_offers?: boolean
          can_manage_reservations?: boolean
          can_manage_team?: boolean
          can_view_audit_logs?: boolean
          can_view_statistics?: boolean
          id?: string
          is_active?: boolean
          joined_at?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["business_member_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_members_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_opening_hours: {
        Row: {
          business_location_id: string
          closes_at: string
          created_at: string
          day_of_week: number
          id: string
          opens_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_location_id: string
          closes_at: string
          created_at?: string
          day_of_week: number
          id?: string
          opens_at: string
          updated_at?: string
        }
        Update: {
          business_location_id?: string
          closes_at?: string
          created_at?: string
          day_of_week?: number
          id?: string
          opens_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_opening_hours_business_location_id_fkey"
            columns: ["business_location_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          created_at: string
          description: string | null
          email: string
          id: string
          is_active: boolean
          legal_name: string
          logo_path: string | null
          name: string
          phone: string | null
          registration_number: string
          rejection_reason: string | null
          tax_number: string
          updated_at: string
          verification_status: Database["public"]["Enums"]["business_verification_status"]
          verified_at: string | null
          verified_by: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          email: string
          id?: string
          is_active?: boolean
          legal_name: string
          logo_path?: string | null
          name: string
          phone?: string | null
          registration_number: string
          rejection_reason?: string | null
          tax_number: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["business_verification_status"]
          verified_at?: string | null
          verified_by?: string | null
          website_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          email?: string
          id?: string
          is_active?: boolean
          legal_name?: string
          logo_path?: string | null
          name?: string
          phone?: string | null
          registration_number?: string
          rejection_reason?: string | null
          tax_number?: string
          updated_at?: string
          verification_status?: Database["public"]["Enums"]["business_verification_status"]
          verified_at?: string | null
          verified_by?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "businesses_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      favorite_businesses: {
        Row: {
          business_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_businesses_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorite_businesses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_deliveries: {
        Row: {
          attempt_count: number
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          device_id: string | null
          error_message: string | null
          id: string
          next_attempt_at: string | null
          notification_id: string
          processing_started_at: string | null
          provider_message_id: string | null
          scheduled_at: string
          sent_at: string | null
          status: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          device_id?: string | null
          error_message?: string | null
          id?: string
          next_attempt_at?: string | null
          notification_id: string
          processing_started_at?: string | null
          provider_message_id?: string | null
          scheduled_at?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          device_id?: string | null
          error_message?: string | null
          id?: string
          next_attempt_at?: string | null
          notification_id?: string
          processing_started_at?: string | null
          provider_message_id?: string | null
          scheduled_at?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_delivery_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_deliveries_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "user_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_deliveries_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          channel: Database["public"]["Enums"]["notification_channel"]
          is_enabled: boolean
          notification_type: Database["public"]["Enums"]["notification_type"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel: Database["public"]["Enums"]["notification_channel"]
          is_enabled?: boolean
          notification_type: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
          user_id: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["notification_channel"]
          is_enabled?: boolean
          notification_type?: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          business_id: string | null
          created_at: string
          deduplication_key: string | null
          id: string
          metadata: NonNullable<Json>
          offer_id: string | null
          read_at: string | null
          reservation_id: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          business_id?: string | null
          created_at?: string
          deduplication_key?: string | null
          id?: string
          metadata?: NonNullable<Json>
          offer_id?: string | null
          read_at?: string | null
          reservation_id?: string | null
          title: string
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          body?: string
          business_id?: string | null
          created_at?: string
          deduplication_key?: string | null
          id?: string
          metadata?: NonNullable<Json>
          offer_id?: string | null
          read_at?: string | null
          reservation_id?: string | null
          title?: string
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_inventory: {
        Row: {
          available_quantity: number | null
          collected_quantity: number
          created_at: string
          low_stock_threshold: number | null
          max_quantity_per_user: number | null
          offer_id: string
          reserved_quantity: number
          total_quantity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available_quantity?: never
          collected_quantity?: number
          created_at?: string
          low_stock_threshold?: number | null
          max_quantity_per_user?: number | null
          offer_id: string
          reserved_quantity?: number
          total_quantity?: number
          updated_at?: string
        }
        Update: {
          available_quantity?: never
          collected_quantity?: number
          created_at?: string
          low_stock_threshold?: number | null
          max_quantity_per_user?: number | null
          offer_id?: string
          reserved_quantity?: number
          total_quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_inventory_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: true
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          business_location_id: string
          category_id: string
          created_at: string
          created_by: string | null
          currency: string
          description: string | null
          discount_percentage: number | null
          discounted_price: number | null
          id: string
          image_path: string | null
          original_price: number | null
          published_at: string | null
          status: Database["public"]["Enums"]["offer_status"]
          terms: string | null
          title: string
          type: Database["public"]["Enums"]["offer_type"]
          updated_at: string
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          business_location_id: string
          category_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          discount_percentage?: number | null
          discounted_price?: number | null
          id?: string
          image_path?: string | null
          original_price?: number | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["offer_status"]
          terms?: string | null
          title: string
          type: Database["public"]["Enums"]["offer_type"]
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          business_location_id?: string
          category_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          discount_percentage?: number | null
          discounted_price?: number | null
          id?: string
          image_path?: string | null
          original_price?: number | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["offer_status"]
          terms?: string | null
          title?: string
          type?: Database["public"]["Enums"]["offer_type"]
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "offers_business_location_id_fkey"
            columns: ["business_location_id"]
            isOneToOne: false
            referencedRelation: "business_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pickup_slots: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          is_active: boolean
          max_reservations: number | null
          offer_id: string
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          is_active?: boolean
          max_reservations?: number | null
          offer_id: string
          starts_at: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          is_active?: boolean
          max_reservations?: number | null
          offer_id?: string
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pickup_slots_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          is_active: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_active?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_admins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          first_name: string
          id: string
          last_name: string
          personalization_enabled: boolean
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          first_name?: string
          id: string
          last_name?: string
          personalization_enabled?: boolean
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          first_name?: string
          id?: string
          last_name?: string
          personalization_enabled?: boolean
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      reservation_tokens: {
        Row: {
          created_at: string
          expires_at: string
          reservation_id: string
          revoked_at: string | null
          token_hash: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          reservation_id: string
          revoked_at?: string | null
          token_hash: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          reservation_id?: string
          revoked_at?: string | null
          token_hash?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservation_tokens_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          currency: string
          expires_at: string
          id: string
          idempotency_key: string
          offer_id: string
          offer_title_snapshot: string
          original_unit_price: number
          pickup_slot_id: string
          quantity: number
          reservation_code: string
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number | null
          unit_price: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          currency?: string
          expires_at: string
          id?: string
          idempotency_key: string
          offer_id: string
          offer_title_snapshot: string
          original_unit_price: number
          pickup_slot_id: string
          quantity: number
          reservation_code: string
          status?: Database["public"]["Enums"]["reservation_status"]
          total_price?: never
          unit_price: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          currency?: string
          expires_at?: string
          id?: string
          idempotency_key?: string
          offer_id?: string
          offer_title_snapshot?: string
          original_unit_price?: number
          pickup_slot_id?: string
          quantity?: number
          reservation_code?: string
          status?: Database["public"]["Enums"]["reservation_status"]
          total_price?: never
          unit_price?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservations_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_pickup_slot_offer_fk"
            columns: ["pickup_slot_id", "offer_id"]
            isOneToOne: false
            referencedRelation: "pickup_slots"
            referencedColumns: ["id", "offer_id"]
          },
          {
            foreignKeyName: "reservations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_offers: {
        Row: {
          created_at: string
          offer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          offer_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          offer_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_offers_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_offers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_devices: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          last_seen_at: string
          platform: string
          push_token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          last_seen_at?: string
          platform: string
          push_token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          last_seen_at?: string
          platform?: string
          push_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_devices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_interests: {
        Row: {
          category_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_interests_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_interests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      business_invitation_status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED"
      business_member_role: "OWNER" | "EMPLOYEE"
      business_verification_status: "PENDING" | "VERIFIED" | "REJECTED"
      notification_channel: "IN_APP" | "PUSH" | "EMAIL"
      notification_delivery_status:
        | "PENDING"
        | "PROCESSING"
        | "SENT"
        | "FAILED"
        | "CANCELLED"
      notification_type:
        | "RESERVATION_CONFIRMED"
        | "RESERVATION_REMINDER"
        | "RESERVATION_CANCELLED"
        | "RESERVATION_CANCELLED_BY_PROVIDER"
        | "RESERVATION_COMPLETED"
        | "RESERVATION_EXPIRED"
        | "NEW_RESERVATION"
        | "LOW_STOCK"
        | "SOLD_OUT"
        | "STOCK_AVAILABLE"
        | "INVITATION_ACCEPTED"
        | "PERMISSIONS_CHANGED"
        | "BUSINESS_VERIFIED"
        | "BUSINESS_REJECTED"
        | "INTEREST_OFFER"
        | "FAVORITE_BUSINESS_OFFER"
        | "SAVED_OFFER_EXPIRING"
        | "PROMOTIONAL_DIGEST"
      offer_status: "DRAFT" | "ACTIVE" | "PAUSED" | "ARCHIVED"
      offer_type: "PROMOTION" | "RESERVABLE"
      reservation_status:
        | "CONFIRMED"
        | "COMPLETED"
        | "CANCELLED"
        | "CANCELLED_BY_PROVIDER"
        | "EXPIRED"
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
      business_invitation_status: ["PENDING", "ACCEPTED", "REVOKED", "EXPIRED"],
      business_member_role: ["OWNER", "EMPLOYEE"],
      business_verification_status: ["PENDING", "VERIFIED", "REJECTED"],
      notification_channel: ["IN_APP", "PUSH", "EMAIL"],
      notification_delivery_status: [
        "PENDING",
        "PROCESSING",
        "SENT",
        "FAILED",
        "CANCELLED",
      ],
      notification_type: [
        "RESERVATION_CONFIRMED",
        "RESERVATION_REMINDER",
        "RESERVATION_CANCELLED",
        "RESERVATION_CANCELLED_BY_PROVIDER",
        "RESERVATION_COMPLETED",
        "RESERVATION_EXPIRED",
        "NEW_RESERVATION",
        "LOW_STOCK",
        "SOLD_OUT",
        "STOCK_AVAILABLE",
        "INVITATION_ACCEPTED",
        "PERMISSIONS_CHANGED",
        "BUSINESS_VERIFIED",
        "BUSINESS_REJECTED",
        "INTEREST_OFFER",
        "FAVORITE_BUSINESS_OFFER",
        "SAVED_OFFER_EXPIRING",
        "PROMOTIONAL_DIGEST",
      ],
      offer_status: ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"],
      offer_type: ["PROMOTION", "RESERVABLE"],
      reservation_status: [
        "CONFIRMED",
        "COMPLETED",
        "CANCELLED",
        "CANCELLED_BY_PROVIDER",
        "EXPIRED",
      ],
    },
  },
} as const
