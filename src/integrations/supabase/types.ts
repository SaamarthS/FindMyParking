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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          base_price: number
          check_in_code: string | null
          created_at: string | null
          end_time: string
          id: string
          listing_id: string
          payment_status: string | null
          start_time: string
          status: Database["public"]["Enums"]["booking_status"] | null
          surge_multiplier: number | null
          total_price: number
          updated_at: string | null
          user_id: string
          vehicle_id: string | null
        }
        Insert: {
          base_price: number
          check_in_code?: string | null
          created_at?: string | null
          end_time: string
          id?: string
          listing_id: string
          payment_status?: string | null
          start_time: string
          status?: Database["public"]["Enums"]["booking_status"] | null
          surge_multiplier?: number | null
          total_price: number
          updated_at?: string | null
          user_id: string
          vehicle_id?: string | null
        }
        Update: {
          base_price?: number
          check_in_code?: string | null
          created_at?: string | null
          end_time?: string
          id?: string
          listing_id?: string
          payment_status?: string | null
          start_time?: string
          status?: Database["public"]["Enums"]["booking_status"] | null
          surge_multiplier?: number | null
          total_price?: number
          updated_at?: string | null
          user_id?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          address: string
          amenities: string[] | null
          availability_type: string
          available_dates: string[] | null
          available_days: number[] | null
          available_slots: number
          base_price_per_hour: number
          city: string
          closing_time: string | null
          created_at: string | null
          description: string | null
          id: string
          is_24_hours: boolean | null
          is_active: boolean | null
          latitude: number
          longitude: number
          opening_time: string | null
          owner_id: string
          photos: string[] | null
          rules: string | null
          title: string
          total_slots: number
          updated_at: string | null
          vehicle_types_supported: Database["public"]["Enums"]["vehicle_type"]
          verified_badge: boolean | null
        }
        Insert: {
          address: string
          amenities?: string[] | null
          availability_type?: string
          available_dates?: string[] | null
          available_days?: number[] | null
          available_slots?: number
          base_price_per_hour: number
          city: string
          closing_time?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_24_hours?: boolean | null
          is_active?: boolean | null
          latitude: number
          longitude: number
          opening_time?: string | null
          owner_id: string
          photos?: string[] | null
          rules?: string | null
          title: string
          total_slots?: number
          updated_at?: string | null
          vehicle_types_supported?: Database["public"]["Enums"]["vehicle_type"]
          verified_badge?: boolean | null
        }
        Update: {
          address?: string
          amenities?: string[] | null
          availability_type?: string
          available_dates?: string[] | null
          available_days?: number[] | null
          available_slots?: number
          base_price_per_hour?: number
          city?: string
          closing_time?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_24_hours?: boolean | null
          is_active?: boolean | null
          latitude?: number
          longitude?: number
          opening_time?: string | null
          owner_id?: string
          photos?: string[] | null
          rules?: string | null
          title?: string
          total_slots?: number
          updated_at?: string | null
          vehicle_types_supported?: Database["public"]["Enums"]["vehicle_type"]
          verified_badge?: boolean | null
        }
        Relationships: []
      }
      owner_details: {
        Row: {
          bank_account: string | null
          business_name: string | null
          created_at: string | null
          id: string
          ifsc_code: string | null
          updated_at: string | null
          upi_id: string | null
          user_id: string
          verified_badge: boolean | null
        }
        Insert: {
          bank_account?: string | null
          business_name?: string | null
          created_at?: string | null
          id?: string
          ifsc_code?: string | null
          updated_at?: string | null
          upi_id?: string | null
          user_id: string
          verified_badge?: boolean | null
        }
        Update: {
          bank_account?: string | null
          business_name?: string | null
          created_at?: string | null
          id?: string
          ifsc_code?: string | null
          updated_at?: string | null
          upi_id?: string | null
          user_id?: string
          verified_badge?: boolean | null
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          created_at: string | null
          id: string
          is_default: boolean | null
          label: string | null
          method_type: string
          updated_at: string | null
          upi_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          label?: string | null
          method_type?: string
          updated_at?: string | null
          upi_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          label?: string | null
          method_type?: string
          updated_at?: string | null
          upi_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          full_name: string | null
          govt_id_url: string | null
          id: string
          kyc_status: Database["public"]["Enums"]["kyc_status"] | null
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          govt_id_url?: string | null
          id: string
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          phone?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          govt_id_url?: string | null
          id?: string
          kyc_status?: Database["public"]["Enums"]["kyc_status"] | null
          phone?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          created_at: string | null
          id: string
          is_default: boolean | null
          license_image_url: string | null
          rc_image_url: string | null
          registration_number: string
          user_id: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          license_image_url?: string | null
          rc_image_url?: string | null
          registration_number: string
          user_id: string
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
        }
        Update: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          license_image_url?: string | null
          rc_image_url?: string | null
          registration_number?: string
          user_id?: string
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      grant_owner_role: {
        Args: { p_business_name: string; p_upi_id: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "user" | "owner" | "admin"
      booking_status:
        | "pending"
        | "confirmed"
        | "active"
        | "completed"
        | "cancelled"
      kyc_status: "pending" | "submitted" | "verified" | "rejected"
      vehicle_type: "car" | "two_wheeler" | "both"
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
      app_role: ["user", "owner", "admin"],
      booking_status: [
        "pending",
        "confirmed",
        "active",
        "completed",
        "cancelled",
      ],
      kyc_status: ["pending", "submitted", "verified", "rejected"],
      vehicle_type: ["car", "two_wheeler", "both"],
    },
  },
} as const
