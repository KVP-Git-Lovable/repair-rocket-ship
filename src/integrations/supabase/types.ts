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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          created_at: string
          created_by: string | null
          customer_name: string
          dispatcher_name: string | null
          duration: string | null
          id: string
          location: string | null
          notes: string | null
          status: string
          ticket_id: string | null
          ticket_number: string | null
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          appointment_date: string
          appointment_time?: string
          created_at?: string
          created_by?: string | null
          customer_name: string
          dispatcher_name?: string | null
          duration?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          status?: string
          ticket_id?: string | null
          ticket_number?: string | null
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          created_at?: string
          created_by?: string | null
          customer_name?: string
          dispatcher_name?: string | null
          duration?: string | null
          id?: string
          location?: string | null
          notes?: string | null
          status?: string
          ticket_id?: string | null
          ticket_number?: string | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      bag_inventory: {
        Row: {
          created_at: string
          dispatcher_id: string
          id: string
          last_updated: string
          min_quantity: number
          part_name: string
          quantity: number
          sku: string | null
        }
        Insert: {
          created_at?: string
          dispatcher_id: string
          id?: string
          last_updated?: string
          min_quantity?: number
          part_name: string
          quantity?: number
          sku?: string | null
        }
        Update: {
          created_at?: string
          dispatcher_id?: string
          id?: string
          last_updated?: string
          min_quantity?: number
          part_name?: string
          quantity?: number
          sku?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bag_inventory_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
      bag_requisitions: {
        Row: {
          approved_by: string | null
          created_at: string
          dispatcher_id: string
          id: string
          notes: string | null
          part_name: string
          quantity_approved: number | null
          quantity_requested: number
          requested_by: string | null
          sku: string | null
          status: Database["public"]["Enums"]["requisition_status"]
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          created_at?: string
          dispatcher_id: string
          id?: string
          notes?: string | null
          part_name: string
          quantity_approved?: number | null
          quantity_requested?: number
          requested_by?: string | null
          sku?: string | null
          status?: Database["public"]["Enums"]["requisition_status"]
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          dispatcher_id?: string
          id?: string
          notes?: string | null
          part_name?: string
          quantity_approved?: number | null
          quantity_requested?: number
          requested_by?: string | null
          sku?: string | null
          status?: Database["public"]["Enums"]["requisition_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bag_requisitions_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
      bag_usage_log: {
        Row: {
          bag_inventory_id: string | null
          customer_name: string | null
          dispatcher_id: string
          id: string
          part_name: string
          quantity_used: number
          ticket_id: string | null
          ticket_number: string | null
          used_at: string
        }
        Insert: {
          bag_inventory_id?: string | null
          customer_name?: string | null
          dispatcher_id: string
          id?: string
          part_name: string
          quantity_used?: number
          ticket_id?: string | null
          ticket_number?: string | null
          used_at?: string
        }
        Update: {
          bag_inventory_id?: string | null
          customer_name?: string | null
          dispatcher_id?: string
          id?: string
          part_name?: string
          quantity_used?: number
          ticket_id?: string | null
          ticket_number?: string | null
          used_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bag_usage_log_bag_inventory_id_fkey"
            columns: ["bag_inventory_id"]
            isOneToOne: false
            referencedRelation: "bag_inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bag_usage_log_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bag_usage_log_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      checkin_log: {
        Row: {
          check_in_time: string
          check_out_time: string | null
          created_at: string
          customer_id: string | null
          customer_name: string
          dispatcher_id: string
          dispatcher_name: string
          id: string
          notes: string | null
          site_address: string | null
          ticket_id: string | null
          ticket_number: string | null
        }
        Insert: {
          check_in_time?: string
          check_out_time?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name: string
          dispatcher_id: string
          dispatcher_name: string
          id?: string
          notes?: string | null
          site_address?: string | null
          ticket_id?: string | null
          ticket_number?: string | null
        }
        Update: {
          check_in_time?: string
          check_out_time?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          dispatcher_id?: string
          dispatcher_name?: string
          id?: string
          notes?: string | null
          site_address?: string | null
          ticket_id?: string | null
          ticket_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "checkin_log_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_log_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkin_log_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_covered_assets: {
        Row: {
          asset_category: string | null
          asset_name: string
          contract_id: string
          coverage_notes: string | null
          created_at: string
          id: string
          model: string | null
          serial_number: string | null
          site_address: string | null
        }
        Insert: {
          asset_category?: string | null
          asset_name: string
          contract_id: string
          coverage_notes?: string | null
          created_at?: string
          id?: string
          model?: string | null
          serial_number?: string | null
          site_address?: string | null
        }
        Update: {
          asset_category?: string | null
          asset_name?: string
          contract_id?: string
          coverage_notes?: string | null
          created_at?: string
          id?: string
          model?: string | null
          serial_number?: string | null
          site_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contract_covered_assets_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      contracts: {
        Row: {
          asset_name: string | null
          auto_renew: boolean | null
          billing_frequency: string | null
          contact_person: string | null
          contact_phone: string | null
          contract_number: string
          contract_type: string
          coverage_type: string | null
          created_at: string
          customer_id: string | null
          customer_name: string
          end_date: string
          exclusions: string | null
          id: string
          inclusions: string | null
          max_breakdowns_per_year: number | null
          penalty_clause: string | null
          pm_frequency: string | null
          pm_visits_per_year: number | null
          sla_resolution_hours: number | null
          sla_response_hours: number | null
          spares_coverage_details: string | null
          spares_included: boolean | null
          start_date: string
          status: string
          terms: string | null
          updated_at: string
          value: number | null
          working_days: string | null
          working_hours: string | null
        }
        Insert: {
          asset_name?: string | null
          auto_renew?: boolean | null
          billing_frequency?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_number: string
          contract_type?: string
          coverage_type?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name: string
          end_date: string
          exclusions?: string | null
          id?: string
          inclusions?: string | null
          max_breakdowns_per_year?: number | null
          penalty_clause?: string | null
          pm_frequency?: string | null
          pm_visits_per_year?: number | null
          sla_resolution_hours?: number | null
          sla_response_hours?: number | null
          spares_coverage_details?: string | null
          spares_included?: boolean | null
          start_date: string
          status?: string
          terms?: string | null
          updated_at?: string
          value?: number | null
          working_days?: string | null
          working_hours?: string | null
        }
        Update: {
          asset_name?: string | null
          auto_renew?: boolean | null
          billing_frequency?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_number?: string
          contract_type?: string
          coverage_type?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          end_date?: string
          exclusions?: string | null
          id?: string
          inclusions?: string | null
          max_breakdowns_per_year?: number | null
          penalty_clause?: string | null
          pm_frequency?: string | null
          pm_visits_per_year?: number | null
          sla_resolution_hours?: number | null
          sla_response_hours?: number | null
          spares_coverage_details?: string | null
          spares_included?: boolean | null
          start_date?: string
          status?: string
          terms?: string | null
          updated_at?: string
          value?: number | null
          working_days?: string | null
          working_hours?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contracts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_assets: {
        Row: {
          amc_expiry: string | null
          asset_name: string
          category: string
          created_at: string
          customer_id: string
          customer_name: string
          id: string
          install_date: string | null
          model: string | null
          serial_number: string | null
          site_address: string | null
          status: string
          updated_at: string
          warranty_expiry: string | null
        }
        Insert: {
          amc_expiry?: string | null
          asset_name: string
          category?: string
          created_at?: string
          customer_id: string
          customer_name: string
          id?: string
          install_date?: string | null
          model?: string | null
          serial_number?: string | null
          site_address?: string | null
          status?: string
          updated_at?: string
          warranty_expiry?: string | null
        }
        Update: {
          amc_expiry?: string | null
          asset_name?: string
          category?: string
          created_at?: string
          customer_id?: string
          customer_name?: string
          id?: string
          install_date?: string | null
          model?: string | null
          serial_number?: string | null
          site_address?: string | null
          status?: string
          updated_at?: string
          warranty_expiry?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_assets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          city: string | null
          contact_person: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      dispatchers: {
        Row: {
          avatar: string | null
          created_at: string
          id: string
          location: string | null
          name: string
          phone: string | null
          rating: number | null
          role: string
          skills: string[] | null
          status: string
          tickets_resolved: number | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          avatar?: string | null
          created_at?: string
          id?: string
          location?: string | null
          name: string
          phone?: string | null
          rating?: number | null
          role?: string
          skills?: string[] | null
          status?: string
          tickets_resolved?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          avatar?: string | null
          created_at?: string
          id?: string
          location?: string | null
          name?: string
          phone?: string | null
          rating?: number | null
          role?: string
          skills?: string[] | null
          status?: string
          tickets_resolved?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      engineer_skills: {
        Row: {
          avg_resolution_hours: number | null
          created_at: string
          dispatcher_id: string
          id: string
          last_used: string | null
          proficiency_level: number
          skill_name: string
          tickets_resolved: number
          updated_at: string
        }
        Insert: {
          avg_resolution_hours?: number | null
          created_at?: string
          dispatcher_id: string
          id?: string
          last_used?: string | null
          proficiency_level?: number
          skill_name: string
          tickets_resolved?: number
          updated_at?: string
        }
        Update: {
          avg_resolution_hours?: number | null
          created_at?: string
          dispatcher_id?: string
          id?: string
          last_used?: string | null
          proficiency_level?: number
          skill_name?: string
          tickets_resolved?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "engineer_skills_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
      engineer_tools: {
        Row: {
          condition: string
          created_at: string
          dispatcher_id: string
          id: string
          notes: string | null
          provisioned_date: string
          return_date: string | null
          serial_number: string | null
          tool_category: string
          tool_name: string
        }
        Insert: {
          condition?: string
          created_at?: string
          dispatcher_id: string
          id?: string
          notes?: string | null
          provisioned_date?: string
          return_date?: string | null
          serial_number?: string | null
          tool_category?: string
          tool_name: string
        }
        Update: {
          condition?: string
          created_at?: string
          dispatcher_id?: string
          id?: string
          notes?: string | null
          provisioned_date?: string
          return_date?: string | null
          serial_number?: string | null
          tool_category?: string
          tool_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "engineer_tools_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          category: string
          created_at: string
          description: string
          dispatcher_id: string | null
          dispatcher_name: string
          id: string
          receipt_url: string | null
          status: string
          submitted_at: string
          ticket_id: string | null
          ticket_number: string | null
        }
        Insert: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          category?: string
          created_at?: string
          description: string
          dispatcher_id?: string | null
          dispatcher_name: string
          id?: string
          receipt_url?: string | null
          status?: string
          submitted_at?: string
          ticket_id?: string | null
          ticket_number?: string | null
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          category?: string
          created_at?: string
          description?: string
          dispatcher_id?: string | null
          dispatcher_name?: string
          id?: string
          receipt_url?: string | null
          status?: string
          submitted_at?: string
          ticket_id?: string | null
          ticket_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          customer_id: string | null
          customer_name: string
          due_date: string | null
          id: string
          invoice_number: string
          items: Json | null
          notes: string | null
          paid_date: string | null
          status: string
          tax: number | null
          ticket_id: string | null
          ticket_number: string | null
          total: number
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name: string
          due_date?: string | null
          id?: string
          invoice_number: string
          items?: Json | null
          notes?: string | null
          paid_date?: string | null
          status?: string
          tax?: number | null
          ticket_id?: string | null
          ticket_number?: string | null
          total?: number
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name?: string
          due_date?: string | null
          id?: string
          invoice_number?: string
          items?: Json | null
          notes?: string | null
          paid_date?: string | null
          status?: string
          tax?: number | null
          ticket_id?: string | null
          ticket_number?: string | null
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_articles: {
        Row: {
          asset_types: string[] | null
          category: string
          content: string
          created_at: string
          created_by: string | null
          helpful_count: number | null
          id: string
          issue_keywords: string[] | null
          tags: string[] | null
          title: string
          updated_at: string
          views: number | null
        }
        Insert: {
          asset_types?: string[] | null
          category?: string
          content: string
          created_at?: string
          created_by?: string | null
          helpful_count?: number | null
          id?: string
          issue_keywords?: string[] | null
          tags?: string[] | null
          title: string
          updated_at?: string
          views?: number | null
        }
        Update: {
          asset_types?: string[] | null
          category?: string
          content?: string
          created_at?: string
          created_by?: string | null
          helpful_count?: number | null
          id?: string
          issue_keywords?: string[] | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          views?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ticket_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          ticket_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          ticket_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          ticket_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_attachments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          asset_name: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          customer_name: string
          description: string | null
          dispatcher_id: string | null
          dispatcher_name: string | null
          id: string
          issue: string
          latitude: number | null
          location_address: string | null
          longitude: number | null
          priority: string
          resolution_notes: string | null
          scheduled_date: string | null
          sla: string | null
          source: string | null
          status: string
          ticket_number: string
          updated_at: string
        }
        Insert: {
          asset_name?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name: string
          description?: string | null
          dispatcher_id?: string | null
          dispatcher_name?: string | null
          id?: string
          issue: string
          latitude?: number | null
          location_address?: string | null
          longitude?: number | null
          priority?: string
          resolution_notes?: string | null
          scheduled_date?: string | null
          sla?: string | null
          source?: string | null
          status?: string
          ticket_number: string
          updated_at?: string
        }
        Update: {
          asset_name?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name?: string
          description?: string | null
          dispatcher_id?: string | null
          dispatcher_name?: string | null
          id?: string
          issue?: string
          latitude?: number | null
          location_address?: string | null
          longitude?: number | null
          priority?: string
          resolution_notes?: string | null
          scheduled_date?: string | null
          sla?: string | null
          source?: string | null
          status?: string
          ticket_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "technician"
      requisition_status: "pending" | "approved" | "rejected" | "fulfilled"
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
      app_role: ["admin", "manager", "technician"],
      requisition_status: ["pending", "approved", "rejected", "fulfilled"],
    },
  },
} as const
