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
    PostgrestVersion: "12.2.12 (cd3cf9e)"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      auto_replies: {
        Row: {
          bot_id: string
          created_at: string
          id: string
          is_active: boolean
          match_type: string
          name: string
          owner_id: string | null
          priority: number
          response_content: Json
          response_type: string
          trigger_keywords: string[] | null
          trigger_type: string
          updated_at: string
        }
        Insert: {
          bot_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          match_type?: string
          name: string
          owner_id?: string | null
          priority?: number
          response_content: Json
          response_type: string
          trigger_keywords?: string[] | null
          trigger_type: string
          updated_at?: string
        }
        Update: {
          bot_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          match_type?: string
          name?: string
          owner_id?: string | null
          priority?: number
          response_content?: Json
          response_type?: string
          trigger_keywords?: string[] | null
          trigger_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "auto_replies_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      bots: {
        Row: {
          avatar_url: string | null
          channel_secret: string
          channel_token: string
          created_at: string
          destination_id: string | null
          id: string
          name: string
          owner_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          channel_secret: string
          channel_token: string
          created_at?: string
          destination_id?: string | null
          id?: string
          name: string
          owner_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          channel_secret?: string
          channel_token?: string
          created_at?: string
          destination_id?: string | null
          id?: string
          name?: string
          owner_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_logs: {
        Row: {
          bot_id: string
          created_at: string
          event_type: string
          group_id: string | null
          id: string
          message_id: string | null
          message_text: string | null
          message_type: string
          owner_id: string | null
          reply_content: Json | null
          room_id: string | null
          user_id: string | null
        }
        Insert: {
          bot_id: string
          created_at?: string
          event_type: string
          group_id?: string | null
          id?: string
          message_id?: string | null
          message_text?: string | null
          message_type: string
          owner_id?: string | null
          reply_content?: Json | null
          room_id?: string | null
          user_id?: string | null
        }
        Update: {
          bot_id?: string
          created_at?: string
          event_type?: string
          group_id?: string | null
          id?: string
          message_id?: string | null
          message_text?: string | null
          message_type?: string
          owner_id?: string | null
          reply_content?: Json | null
          room_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_logs_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_accounts: {
        Row: {
          bot_id: string
          created_at: string
          display_name: string
          id: string
          line_user_id: string
          notes: string | null
          owner_id: string | null
          picture_url: string | null
          status: string
          total_balance: number
          updated_at: string
        }
        Insert: {
          bot_id: string
          created_at?: string
          display_name?: string
          id?: string
          line_user_id: string
          notes?: string | null
          owner_id?: string | null
          picture_url?: string | null
          status?: string
          total_balance?: number
          updated_at?: string
        }
        Update: {
          bot_id?: string
          created_at?: string
          display_name?: string
          id?: string
          line_user_id?: string
          notes?: string | null
          owner_id?: string | null
          picture_url?: string | null
          status?: string
          total_balance?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_accounts_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_settings: {
        Row: {
          add_credit_keywords: string[] | null
          auto_confirm_payments: boolean
          bot_id: string
          check_balance_keywords: string[] | null
          created_at: string
          id: string
          is_enabled: boolean
          owner_id: string | null
          pay_keywords: string[] | null
          payment_info: string | null
          payment_qr_url: string | null
          reminder_message: string | null
          updated_at: string
        }
        Insert: {
          add_credit_keywords?: string[] | null
          auto_confirm_payments?: boolean
          bot_id: string
          check_balance_keywords?: string[] | null
          created_at?: string
          id?: string
          is_enabled?: boolean
          owner_id?: string | null
          pay_keywords?: string[] | null
          payment_info?: string | null
          payment_qr_url?: string | null
          reminder_message?: string | null
          updated_at?: string
        }
        Update: {
          add_credit_keywords?: string[] | null
          auto_confirm_payments?: boolean
          bot_id?: string
          check_balance_keywords?: string[] | null
          created_at?: string
          id?: string
          is_enabled?: boolean
          owner_id?: string | null
          pay_keywords?: string[] | null
          payment_info?: string | null
          payment_qr_url?: string | null
          reminder_message?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_settings_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: true
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_transactions: {
        Row: {
          account_id: string
          ai_extracted_data: Json | null
          amount: number
          bot_id: string
          confirmed_by: string | null
          created_at: string
          description: string | null
          id: string
          is_confirmed: boolean
          owner_id: string | null
          reference_image_url: string | null
          sender_user_id: string | null
          type: string
        }
        Insert: {
          account_id: string
          ai_extracted_data?: Json | null
          amount?: number
          bot_id: string
          confirmed_by?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_confirmed?: boolean
          owner_id?: string | null
          reference_image_url?: string | null
          sender_user_id?: string | null
          type?: string
        }
        Update: {
          account_id?: string
          ai_extracted_data?: Json | null
          amount?: number
          bot_id?: string
          confirmed_by?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_confirmed?: boolean
          owner_id?: string | null
          reference_image_url?: string | null
          sender_user_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "credit_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_transactions_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      message_history: {
        Row: {
          bot_id: string
          id: string
          messages: Json
          owner_id: string | null
          recipient_ids: Json
          sent_at: string
          status: string
        }
        Insert: {
          bot_id: string
          id?: string
          messages: Json
          owner_id?: string | null
          recipient_ids: Json
          sent_at?: string
          status: string
        }
        Update: {
          bot_id?: string
          id?: string
          messages?: Json
          owner_id?: string | null
          recipient_ids?: Json
          sent_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_history_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          item_name: string
          order_id: string
          owner_id: string | null
          price: number
          quantity: number
        }
        Insert: {
          created_at?: string
          id?: string
          item_name: string
          order_id: string
          owner_id?: string | null
          price?: number
          quantity?: number
        }
        Update: {
          created_at?: string
          id?: string
          item_name?: string
          order_id?: string
          owner_id?: string | null
          price?: number
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string
          bot_id: string | null
          created_at: string
          customer_name: string
          id: string
          line_id: string | null
          order_date: string
          order_number: string
          owner_id: string | null
          phone: string
          status: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          address: string
          bot_id?: string | null
          created_at?: string
          customer_name: string
          id?: string
          line_id?: string | null
          order_date: string
          order_number: string
          owner_id?: string | null
          phone: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          address?: string
          bot_id?: string | null
          created_at?: string
          customer_name?: string
          id?: string
          line_id?: string | null
          order_date?: string
          order_number?: string
          owner_id?: string | null
          phone?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          max_bots: number
          max_push_per_month: number
          max_recipients: number
          name: string
          price_monthly: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          max_bots?: number
          max_push_per_month?: number
          max_recipients?: number
          name: string
          price_monthly?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          max_bots?: number
          max_push_per_month?: number
          max_recipients?: number
          name?: string
          price_monthly?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      recipients: {
        Row: {
          bot_id: string | null
          created_at: string
          id: string
          line_id: string
          name: string
          owner_id: string | null
          picture_url: string | null
          type: string
          updated_at: string
        }
        Insert: {
          bot_id?: string | null
          created_at?: string
          id?: string
          line_id: string
          name: string
          owner_id?: string | null
          picture_url?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          bot_id?: string | null
          created_at?: string
          id?: string
          line_id?: string
          name?: string
          owner_id?: string | null
          picture_url?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      rich_menus: {
        Row: {
          alias_id: string | null
          areas: Json
          bot_id: string
          chat_bar_text: string
          created_at: string
          id: string
          image_url: string | null
          is_default: boolean
          line_rich_menu_id: string | null
          name: string
          owner_id: string | null
          selected: boolean
          size: Json
          updated_at: string
        }
        Insert: {
          alias_id?: string | null
          areas?: Json
          bot_id: string
          chat_bar_text?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_default?: boolean
          line_rich_menu_id?: string | null
          name: string
          owner_id?: string | null
          selected?: boolean
          size?: Json
          updated_at?: string
        }
        Update: {
          alias_id?: string | null
          areas?: Json
          bot_id?: string
          chat_bar_text?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_default?: boolean
          line_rich_menu_id?: string | null
          name?: string
          owner_id?: string | null
          selected?: boolean
          size?: Json
          updated_at?: string
        }
        Relationships: []
      }
      saved_customers: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          owner_id: string | null
          phone_number: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          owner_id?: string | null
          phone_number?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          owner_id?: string | null
          phone_number?: string | null
        }
        Relationships: []
      }
      saved_products: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string | null
        }
        Relationships: []
      }
      saved_quick_replies: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string | null
          quick_replies: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id?: string | null
          quick_replies: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string | null
          quick_replies?: Json
          updated_at?: string
        }
        Relationships: []
      }
      templates: {
        Row: {
          alt_text: string | null
          content: string
          created_at: string
          id: string
          name: string
          owner_id: string | null
          type: string
          updated_at: string
        }
        Insert: {
          alt_text?: string | null
          content: string
          created_at?: string
          id?: string
          name: string
          owner_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          alt_text?: string | null
          content?: string
          created_at?: string
          id?: string
          name?: string
          owner_id?: string | null
          type?: string
          updated_at?: string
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
          role?: Database["public"]["Enums"]["app_role"]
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
      user_subscriptions: {
        Row: {
          created_at: string
          cycle_started_at: string
          expires_at: string | null
          id: string
          plan_id: string
          push_used_this_month: number
          starts_at: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          cycle_started_at?: string
          expires_at?: string | null
          id?: string
          plan_id: string
          push_used_this_month?: number
          starts_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          cycle_started_at?: string
          expires_at?: string | null
          id?: string
          plan_id?: string
          push_used_this_month?: number
          starts_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      welcome_templates: {
        Row: {
          body_text: string
          bot_id: string
          button_action_text: string
          button_action_type: string
          button_action_url: string | null
          button_color: string
          button_postback_data: string | null
          button_text: string
          created_at: string
          footer_bg_color: string
          footer_text: string | null
          header_bg_color: string
          header_text: string
          header_text_color: string
          id: string
          is_active: boolean
          linked_auto_reply_ids: Json
          linked_template_ids: Json
          name: string
          owner_id: string | null
          products: Json
          promo_badges: Json
          quick_replies: Json
          shop_logo_url: string | null
          updated_at: string
        }
        Insert: {
          body_text?: string
          bot_id: string
          button_action_text?: string
          button_action_type?: string
          button_action_url?: string | null
          button_color?: string
          button_postback_data?: string | null
          button_text?: string
          created_at?: string
          footer_bg_color?: string
          footer_text?: string | null
          header_bg_color?: string
          header_text?: string
          header_text_color?: string
          id?: string
          is_active?: boolean
          linked_auto_reply_ids?: Json
          linked_template_ids?: Json
          name?: string
          owner_id?: string | null
          products?: Json
          promo_badges?: Json
          quick_replies?: Json
          shop_logo_url?: string | null
          updated_at?: string
        }
        Update: {
          body_text?: string
          bot_id?: string
          button_action_text?: string
          button_action_type?: string
          button_action_url?: string | null
          button_color?: string
          button_postback_data?: string | null
          button_text?: string
          created_at?: string
          footer_bg_color?: string
          footer_text?: string | null
          header_bg_color?: string
          header_text?: string
          header_text_color?: string
          id?: string
          is_active?: boolean
          linked_auto_reply_ids?: Json
          linked_template_ids?: Json
          name?: string
          owner_id?: string | null
          products?: Json
          promo_badges?: Json
          quick_replies?: Json
          shop_logo_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "welcome_templates_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: true
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_orphan_data: { Args: { _target_user: string }; Returns: Json }
      get_bot_owner: { Args: { _bot_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
