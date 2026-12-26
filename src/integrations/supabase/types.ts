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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      brands: {
        Row: {
          created_at: string
          description: string | null
          id: string
          logo_url: string | null
          name: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          name: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      case_closures: {
        Row: {
          closed_at: string
          closed_by: string | null
          closure_type: string
          created_at: string
          customer_name: string
          follow_up_date: string | null
          follow_up_notes: string | null
          follow_up_required: boolean | null
          id: string
          labor_hours: number | null
          parts_used: string | null
          resolution_summary: string | null
          root_cause: string | null
          ticket_id: string
          ticket_number: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string
          closed_by?: string | null
          closure_type?: string
          created_at?: string
          customer_name: string
          follow_up_date?: string | null
          follow_up_notes?: string | null
          follow_up_required?: boolean | null
          id?: string
          labor_hours?: number | null
          parts_used?: string | null
          resolution_summary?: string | null
          root_cause?: string | null
          ticket_id: string
          ticket_number?: string | null
        }
        Update: {
          closed_at?: string
          closed_by?: string | null
          closure_type?: string
          created_at?: string
          customer_name?: string
          follow_up_date?: string | null
          follow_up_notes?: string | null
          follow_up_required?: boolean | null
          id?: string
          labor_hours?: number | null
          parts_used?: string | null
          resolution_summary?: string | null
          root_cause?: string | null
          ticket_id?: string
          ticket_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "case_closures_ticket_id_fkey"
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
        ComputedFields: never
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
      checklist_template_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_required: boolean
          item_order: number
          template_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_required?: boolean
          item_order?: number
          template_id: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_required?: boolean
          item_order?: number
          template_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_template_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "checklist_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_templates: {
        Row: {
          asset_category: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          product_category_id: string | null
          product_id: string | null
          service_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          product_category_id?: string | null
          product_id?: string | null
          service_type?: string
          updated_at?: string
        }
        Update: {
          asset_category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          product_category_id?: string | null
          product_id?: string | null
          service_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_templates_product_category_id_fkey"
            columns: ["product_category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_templates_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      competency_framework: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          id: string
          level_name: string
          max_score: number
          min_score: number
          requirements: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          level_name: string
          max_score?: number
          min_score?: number
          requirements?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          level_name?: string
          max_score?: number
          min_score?: number
          requirements?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      contract_covered_assets: {
        Row: {
          asset_category: string | null
          asset_name: string
          contract_id: string
          coverage_notes: string | null
          created_at: string
          custom_pm_frequency: string | null
          custom_pm_visits_per_year: number | null
          custom_sla_resolution_hours: number | null
          custom_sla_response_hours: number | null
          customer_asset_id: string | null
          id: string
          model: string | null
          same_address: boolean
          same_sla_pm: boolean
          serial_number: string | null
          site_address: string | null
        }
        ComputedFields: never
        Insert: {
          asset_category?: string | null
          asset_name: string
          contract_id: string
          coverage_notes?: string | null
          created_at?: string
          custom_pm_frequency?: string | null
          custom_pm_visits_per_year?: number | null
          custom_sla_resolution_hours?: number | null
          custom_sla_response_hours?: number | null
          customer_asset_id?: string | null
          id?: string
          model?: string | null
          same_address?: boolean
          same_sla_pm?: boolean
          serial_number?: string | null
          site_address?: string | null
        }
        Update: {
          asset_category?: string | null
          asset_name?: string
          contract_id?: string
          coverage_notes?: string | null
          created_at?: string
          custom_pm_frequency?: string | null
          custom_pm_visits_per_year?: number | null
          custom_sla_resolution_hours?: number | null
          custom_sla_response_hours?: number | null
          customer_asset_id?: string | null
          id?: string
          model?: string | null
          same_address?: boolean
          same_sla_pm?: boolean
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
          {
            foreignKeyName: "contract_covered_assets_customer_asset_id_fkey"
            columns: ["customer_asset_id"]
            isOneToOne: false
            referencedRelation: "customer_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_spare_parts: {
        Row: {
          contract_id: string
          coverage_status: string
          created_at: string
          id: string
          notes: string | null
          spare_part_id: string
        }
        ComputedFields: never
        Insert: {
          contract_id: string
          coverage_status?: string
          created_at?: string
          id?: string
          notes?: string | null
          spare_part_id: string
        }
        Update: {
          contract_id?: string
          coverage_status?: string
          created_at?: string
          id?: string
          notes?: string | null
          spare_part_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_spare_parts_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_spare_parts_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_template_spare_parts: {
        Row: {
          coverage_status: string
          created_at: string
          id: string
          notes: string | null
          spare_part_id: string
          template_id: string
        }
        ComputedFields: never
        Insert: {
          coverage_status?: string
          created_at?: string
          id?: string
          notes?: string | null
          spare_part_id: string
          template_id: string
        }
        Update: {
          coverage_status?: string
          created_at?: string
          id?: string
          notes?: string | null
          spare_part_id?: string
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contract_template_spare_parts_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contract_template_spare_parts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "contract_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_templates: {
        Row: {
          after_hours_multiplier: number | null
          annual_escalation_percent: number | null
          annual_value: number | null
          asset_category: string | null
          auto_renew: boolean | null
          billing_frequency: string | null
          consumables_included: boolean | null
          consumables_limit: number | null
          consumables_list: string | null
          contract_type: string
          coverage_type: string | null
          created_at: string
          created_by: string | null
          description: string | null
          escalation_matrix: NonNullable<Json>
          exclusions: string | null
          id: string
          inclusions: string | null
          labour_hours_included: number | null
          labour_included: boolean | null
          labour_rate_per_hour: number | null
          max_breakdowns_per_year: number | null
          name: string
          payment_terms_days: number | null
          penalty_applicable: boolean | null
          penalty_calculation_basis: string | null
          penalty_clause: string | null
          penalty_grace_period_days: number | null
          penalty_max_percent: number | null
          penalty_rate_percent: number | null
          penalty_type: string | null
          pm_frequency: string | null
          pm_program: NonNullable<Json>
          pm_visits_per_year: number | null
          pricing_model: string | null
          priority_sla: NonNullable<Json>
          renewal_notice_days: number | null
          service_types: string[]
          sla_penalties_apply: boolean | null
          sla_penalty_details: string | null
          sla_resolution_hours: number | null
          sla_response_hours: number | null
          spares_coverage_details: string | null
          spares_coverage_percent: number | null
          spares_excluded_items: string | null
          spares_included: boolean | null
          spares_max_value: number | null
          target_uptime_percent: number | null
          terms: string | null
          travel_included: boolean | null
          travel_radius_km: number | null
          travel_rate_per_km: number | null
          updated_at: string
          visit_charge: number | null
          working_days: string | null
          working_hours: string | null
        }
        ComputedFields: never
        Insert: {
          after_hours_multiplier?: number | null
          annual_escalation_percent?: number | null
          annual_value?: number | null
          asset_category?: string | null
          auto_renew?: boolean | null
          billing_frequency?: string | null
          consumables_included?: boolean | null
          consumables_limit?: number | null
          consumables_list?: string | null
          contract_type?: string
          coverage_type?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          escalation_matrix?: NonNullable<Json>
          exclusions?: string | null
          id?: string
          inclusions?: string | null
          labour_hours_included?: number | null
          labour_included?: boolean | null
          labour_rate_per_hour?: number | null
          max_breakdowns_per_year?: number | null
          name: string
          payment_terms_days?: number | null
          penalty_applicable?: boolean | null
          penalty_calculation_basis?: string | null
          penalty_clause?: string | null
          penalty_grace_period_days?: number | null
          penalty_max_percent?: number | null
          penalty_rate_percent?: number | null
          penalty_type?: string | null
          pm_frequency?: string | null
          pm_program?: NonNullable<Json>
          pm_visits_per_year?: number | null
          pricing_model?: string | null
          priority_sla?: NonNullable<Json>
          renewal_notice_days?: number | null
          service_types?: string[]
          sla_penalties_apply?: boolean | null
          sla_penalty_details?: string | null
          sla_resolution_hours?: number | null
          sla_response_hours?: number | null
          spares_coverage_details?: string | null
          spares_coverage_percent?: number | null
          spares_excluded_items?: string | null
          spares_included?: boolean | null
          spares_max_value?: number | null
          target_uptime_percent?: number | null
          terms?: string | null
          travel_included?: boolean | null
          travel_radius_km?: number | null
          travel_rate_per_km?: number | null
          updated_at?: string
          visit_charge?: number | null
          working_days?: string | null
          working_hours?: string | null
        }
        Update: {
          after_hours_multiplier?: number | null
          annual_escalation_percent?: number | null
          annual_value?: number | null
          asset_category?: string | null
          auto_renew?: boolean | null
          billing_frequency?: string | null
          consumables_included?: boolean | null
          consumables_limit?: number | null
          consumables_list?: string | null
          contract_type?: string
          coverage_type?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          escalation_matrix?: NonNullable<Json>
          exclusions?: string | null
          id?: string
          inclusions?: string | null
          labour_hours_included?: number | null
          labour_included?: boolean | null
          labour_rate_per_hour?: number | null
          max_breakdowns_per_year?: number | null
          name?: string
          payment_terms_days?: number | null
          penalty_applicable?: boolean | null
          penalty_calculation_basis?: string | null
          penalty_clause?: string | null
          penalty_grace_period_days?: number | null
          penalty_max_percent?: number | null
          penalty_rate_percent?: number | null
          penalty_type?: string | null
          pm_frequency?: string | null
          pm_program?: NonNullable<Json>
          pm_visits_per_year?: number | null
          pricing_model?: string | null
          priority_sla?: NonNullable<Json>
          renewal_notice_days?: number | null
          service_types?: string[]
          sla_penalties_apply?: boolean | null
          sla_penalty_details?: string | null
          sla_resolution_hours?: number | null
          sla_response_hours?: number | null
          spares_coverage_details?: string | null
          spares_coverage_percent?: number | null
          spares_excluded_items?: string | null
          spares_included?: boolean | null
          spares_max_value?: number | null
          target_uptime_percent?: number | null
          terms?: string | null
          travel_included?: boolean | null
          travel_radius_km?: number | null
          travel_rate_per_km?: number | null
          updated_at?: string
          visit_charge?: number | null
          working_days?: string | null
          working_hours?: string | null
        }
        Relationships: []
      }
      contracts: {
        Row: {
          address: string | null
          after_hours_multiplier: number | null
          annual_escalation_percent: number | null
          asset_name: string | null
          auto_renew: boolean | null
          billing_frequency: string | null
          consumables_included: boolean | null
          consumables_limit: number | null
          consumables_list: string | null
          contact_person: string | null
          contact_phone: string | null
          contract_number: string
          contract_type: string
          coverage_type: string | null
          created_at: string
          customer_id: string | null
          customer_name: string
          end_date: string
          escalation_matrix: NonNullable<Json>
          exclusions: string | null
          id: string
          inclusions: string | null
          labour_hours_included: number | null
          labour_included: boolean | null
          labour_rate_per_hour: number | null
          max_breakdowns_per_year: number | null
          payment_terms_days: number | null
          penalty_applicable: boolean | null
          penalty_calculation_basis: string | null
          penalty_clause: string | null
          penalty_grace_period_days: number | null
          penalty_max_percent: number | null
          penalty_rate_percent: number | null
          penalty_type: string | null
          pm_frequency: string | null
          pm_program: NonNullable<Json>
          pm_visits_per_year: number | null
          pricing_model: string | null
          priority_sla: NonNullable<Json>
          renewal_notice_days: number | null
          service_types: string[]
          service_value: number | null
          sla_penalties_apply: boolean | null
          sla_penalty_details: string | null
          sla_resolution_hours: number | null
          sla_response_hours: number | null
          spares_coverage_details: string | null
          spares_coverage_percent: number | null
          spares_excluded_items: string | null
          spares_included: boolean | null
          spares_max_value: number | null
          start_date: string
          status: string
          target_uptime_percent: number | null
          template_id: string | null
          terms: string | null
          travel_included: boolean | null
          travel_radius_km: number | null
          travel_rate_per_km: number | null
          updated_at: string
          value: number | null
          visit_charge: number | null
          working_days: string | null
          working_hours: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          after_hours_multiplier?: number | null
          annual_escalation_percent?: number | null
          asset_name?: string | null
          auto_renew?: boolean | null
          billing_frequency?: string | null
          consumables_included?: boolean | null
          consumables_limit?: number | null
          consumables_list?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_number: string
          contract_type?: string
          coverage_type?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name: string
          end_date: string
          escalation_matrix?: NonNullable<Json>
          exclusions?: string | null
          id?: string
          inclusions?: string | null
          labour_hours_included?: number | null
          labour_included?: boolean | null
          labour_rate_per_hour?: number | null
          max_breakdowns_per_year?: number | null
          payment_terms_days?: number | null
          penalty_applicable?: boolean | null
          penalty_calculation_basis?: string | null
          penalty_clause?: string | null
          penalty_grace_period_days?: number | null
          penalty_max_percent?: number | null
          penalty_rate_percent?: number | null
          penalty_type?: string | null
          pm_frequency?: string | null
          pm_program?: NonNullable<Json>
          pm_visits_per_year?: number | null
          pricing_model?: string | null
          priority_sla?: NonNullable<Json>
          renewal_notice_days?: number | null
          service_types?: string[]
          service_value?: number | null
          sla_penalties_apply?: boolean | null
          sla_penalty_details?: string | null
          sla_resolution_hours?: number | null
          sla_response_hours?: number | null
          spares_coverage_details?: string | null
          spares_coverage_percent?: number | null
          spares_excluded_items?: string | null
          spares_included?: boolean | null
          spares_max_value?: number | null
          start_date: string
          status?: string
          target_uptime_percent?: number | null
          template_id?: string | null
          terms?: string | null
          travel_included?: boolean | null
          travel_radius_km?: number | null
          travel_rate_per_km?: number | null
          updated_at?: string
          value?: number | null
          visit_charge?: number | null
          working_days?: string | null
          working_hours?: string | null
        }
        Update: {
          address?: string | null
          after_hours_multiplier?: number | null
          annual_escalation_percent?: number | null
          asset_name?: string | null
          auto_renew?: boolean | null
          billing_frequency?: string | null
          consumables_included?: boolean | null
          consumables_limit?: number | null
          consumables_list?: string | null
          contact_person?: string | null
          contact_phone?: string | null
          contract_number?: string
          contract_type?: string
          coverage_type?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          end_date?: string
          escalation_matrix?: NonNullable<Json>
          exclusions?: string | null
          id?: string
          inclusions?: string | null
          labour_hours_included?: number | null
          labour_included?: boolean | null
          labour_rate_per_hour?: number | null
          max_breakdowns_per_year?: number | null
          payment_terms_days?: number | null
          penalty_applicable?: boolean | null
          penalty_calculation_basis?: string | null
          penalty_clause?: string | null
          penalty_grace_period_days?: number | null
          penalty_max_percent?: number | null
          penalty_rate_percent?: number | null
          penalty_type?: string | null
          pm_frequency?: string | null
          pm_program?: NonNullable<Json>
          pm_visits_per_year?: number | null
          pricing_model?: string | null
          priority_sla?: NonNullable<Json>
          renewal_notice_days?: number | null
          service_types?: string[]
          service_value?: number | null
          sla_penalties_apply?: boolean | null
          sla_penalty_details?: string | null
          sla_resolution_hours?: number | null
          sla_response_hours?: number | null
          spares_coverage_details?: string | null
          spares_coverage_percent?: number | null
          spares_excluded_items?: string | null
          spares_included?: boolean | null
          spares_max_value?: number | null
          start_date?: string
          status?: string
          target_uptime_percent?: number | null
          template_id?: string | null
          terms?: string | null
          travel_included?: boolean | null
          travel_radius_km?: number | null
          travel_rate_per_km?: number | null
          updated_at?: string
          value?: number | null
          visit_charge?: number | null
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
          {
            foreignKeyName: "contracts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "contract_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_assets: {
        Row: {
          amc_expiry: string | null
          asset_name: string
          category: string
          commissioning_date: string | null
          contract_id: string | null
          created_at: string
          customer_id: string
          customer_name: string
          decommission_date: string | null
          id: string
          install_date: string | null
          last_service_date: string | null
          lifecycle_status: string
          model: string | null
          next_pm_date: string | null
          notes: string | null
          product_id: string | null
          serial_number: string | null
          site_address: string | null
          status: string
          updated_at: string
          warranty_expiry: string | null
        }
        ComputedFields: never
        Insert: {
          amc_expiry?: string | null
          asset_name: string
          category?: string
          commissioning_date?: string | null
          contract_id?: string | null
          created_at?: string
          customer_id: string
          customer_name: string
          decommission_date?: string | null
          id?: string
          install_date?: string | null
          last_service_date?: string | null
          lifecycle_status?: string
          model?: string | null
          next_pm_date?: string | null
          notes?: string | null
          product_id?: string | null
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
          commissioning_date?: string | null
          contract_id?: string | null
          created_at?: string
          customer_id?: string
          customer_name?: string
          decommission_date?: string | null
          id?: string
          install_date?: string | null
          last_service_date?: string | null
          lifecycle_status?: string
          model?: string | null
          next_pm_date?: string | null
          notes?: string | null
          product_id?: string | null
          serial_number?: string | null
          site_address?: string | null
          status?: string
          updated_at?: string
          warranty_expiry?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_assets_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_assets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_assets_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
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
        ComputedFields: never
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
      defect_reports: {
        Row: {
          asset_name: string | null
          assigned_to: string | null
          corrective_action: string | null
          created_at: string
          defect_type: string
          description: string | null
          id: string
          reported_by: string | null
          root_cause_analysis: string | null
          severity: string
          status: string
          ticket_id: string | null
          ticket_number: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_name?: string | null
          assigned_to?: string | null
          corrective_action?: string | null
          created_at?: string
          defect_type?: string
          description?: string | null
          id?: string
          reported_by?: string | null
          root_cause_analysis?: string | null
          severity?: string
          status?: string
          ticket_id?: string | null
          ticket_number?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          asset_name?: string | null
          assigned_to?: string | null
          corrective_action?: string | null
          created_at?: string
          defect_type?: string
          description?: string | null
          id?: string
          reported_by?: string | null
          root_cause_analysis?: string | null
          severity?: string
          status?: string
          ticket_id?: string | null
          ticket_number?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "defect_reports_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      dispatcher_engineers: {
        Row: {
          assigned_at: string
          dispatcher_id: string
          engineer_id: string
          id: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          dispatcher_id: string
          engineer_id: string
          id?: string
          notes?: string | null
        }
        Update: {
          assigned_at?: string
          dispatcher_id?: string
          engineer_id?: string
          id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dispatcher_engineers_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispatcher_engineers_engineer_id_fkey"
            columns: ["engineer_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
      dispatchers: {
        Row: {
          aspiration: string | null
          avatar: string | null
          bio: string | null
          certifications: string[] | null
          competency_level: string | null
          competency_score: number | null
          created_at: string
          date_of_joining: string | null
          email: string | null
          experience_years: number | null
          id: string
          location: string | null
          name: string
          phone: string | null
          qualification: string | null
          rating: number | null
          region: string | null
          reports_to: string | null
          role: string
          skills: string[] | null
          specialization: string | null
          status: string
          tickets_resolved: number | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          aspiration?: string | null
          avatar?: string | null
          bio?: string | null
          certifications?: string[] | null
          competency_level?: string | null
          competency_score?: number | null
          created_at?: string
          date_of_joining?: string | null
          email?: string | null
          experience_years?: number | null
          id?: string
          location?: string | null
          name: string
          phone?: string | null
          qualification?: string | null
          rating?: number | null
          region?: string | null
          reports_to?: string | null
          role?: string
          skills?: string[] | null
          specialization?: string | null
          status?: string
          tickets_resolved?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          aspiration?: string | null
          avatar?: string | null
          bio?: string | null
          certifications?: string[] | null
          competency_level?: string | null
          competency_score?: number | null
          created_at?: string
          date_of_joining?: string | null
          email?: string | null
          experience_years?: number | null
          id?: string
          location?: string | null
          name?: string
          phone?: string | null
          qualification?: string | null
          rating?: number | null
          region?: string | null
          reports_to?: string | null
          role?: string
          skills?: string[] | null
          specialization?: string | null
          status?: string
          tickets_resolved?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dispatchers_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
      engineer_availability: {
        Row: {
          created_at: string
          date: string
          dispatcher_id: string
          end_time: string | null
          id: string
          notes: string | null
          start_time: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          dispatcher_id: string
          end_time?: string | null
          id?: string
          notes?: string | null
          start_time?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          date?: string
          dispatcher_id?: string
          end_time?: string | null
          id?: string
          notes?: string | null
          start_time?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "engineer_availability_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
      engineer_certifications: {
        Row: {
          certification_name: string
          certification_number: string | null
          created_at: string
          dispatcher_id: string
          expiry_date: string | null
          id: string
          issue_date: string | null
          issuing_authority: string | null
          notes: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          certification_name: string
          certification_number?: string | null
          created_at?: string
          dispatcher_id: string
          expiry_date?: string | null
          id?: string
          issue_date?: string | null
          issuing_authority?: string | null
          notes?: string | null
          status?: string
        }
        Update: {
          certification_name?: string
          certification_number?: string | null
          created_at?: string
          dispatcher_id?: string
          expiry_date?: string | null
          id?: string
          issue_date?: string | null
          issuing_authority?: string | null
          notes?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "engineer_certifications_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
      engineer_skills: {
        Row: {
          avg_resolution_hours: number | null
          brand_id: string | null
          created_at: string
          dispatcher_id: string
          id: string
          last_used: string | null
          proficiency_level: number
          skill_master_id: string | null
          skill_name: string
          tickets_resolved: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avg_resolution_hours?: number | null
          brand_id?: string | null
          created_at?: string
          dispatcher_id: string
          id?: string
          last_used?: string | null
          proficiency_level?: number
          skill_master_id?: string | null
          skill_name: string
          tickets_resolved?: number
          updated_at?: string
        }
        Update: {
          avg_resolution_hours?: number | null
          brand_id?: string | null
          created_at?: string
          dispatcher_id?: string
          id?: string
          last_used?: string | null
          proficiency_level?: number
          skill_master_id?: string | null
          skill_name?: string
          tickets_resolved?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "engineer_skills_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engineer_skills_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engineer_skills_skill_master_id_fkey"
            columns: ["skill_master_id"]
            isOneToOne: false
            referencedRelation: "skill_master"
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
        ComputedFields: never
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
      escalations: {
        Row: {
          created_at: string
          customer_name: string
          description: string | null
          escalated_by: string | null
          escalated_to: string | null
          escalation_level: string
          id: string
          reason: string
          resolution_notes: string | null
          status: string
          ticket_id: string
          ticket_number: string | null
          updated_at: string
          video_call_completed: boolean | null
          video_call_scheduled_at: string | null
          video_call_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_name: string
          description?: string | null
          escalated_by?: string | null
          escalated_to?: string | null
          escalation_level?: string
          id?: string
          reason: string
          resolution_notes?: string | null
          status?: string
          ticket_id: string
          ticket_number?: string | null
          updated_at?: string
          video_call_completed?: boolean | null
          video_call_scheduled_at?: string | null
          video_call_url?: string | null
        }
        Update: {
          created_at?: string
          customer_name?: string
          description?: string | null
          escalated_by?: string | null
          escalated_to?: string | null
          escalation_level?: string
          id?: string
          reason?: string
          resolution_notes?: string | null
          status?: string
          ticket_id?: string
          ticket_number?: string | null
          updated_at?: string
          video_call_completed?: boolean | null
          video_call_scheduled_at?: string | null
          video_call_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "escalations_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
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
        ComputedFields: never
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
        ComputedFields: never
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
          author_name: string | null
          category: string
          content: string
          created_at: string
          created_by: string | null
          dislike_count: number | null
          faqs: Json | null
          helpful_count: number | null
          id: string
          issue_keywords: string[] | null
          product_category_id: string | null
          product_id: string | null
          service_types: string[] | null
          tags: string[] | null
          title: string
          updated_at: string
          video_url: string | null
          views: number | null
        }
        ComputedFields: never
        Insert: {
          asset_types?: string[] | null
          author_name?: string | null
          category?: string
          content: string
          created_at?: string
          created_by?: string | null
          dislike_count?: number | null
          faqs?: Json | null
          helpful_count?: number | null
          id?: string
          issue_keywords?: string[] | null
          product_category_id?: string | null
          product_id?: string | null
          service_types?: string[] | null
          tags?: string[] | null
          title: string
          updated_at?: string
          video_url?: string | null
          views?: number | null
        }
        Update: {
          asset_types?: string[] | null
          author_name?: string | null
          category?: string
          content?: string
          created_at?: string
          created_by?: string | null
          dislike_count?: number | null
          faqs?: Json | null
          helpful_count?: number | null
          id?: string
          issue_keywords?: string[] | null
          product_category_id?: string | null
          product_id?: string | null
          service_types?: string[] | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          video_url?: string | null
          views?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_articles_product_category_id_fkey"
            columns: ["product_category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_articles_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      knowledge_comments: {
        Row: {
          article_id: string
          author_name: string
          content: string
          created_at: string
          id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          author_name?: string
          content: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          article_id?: string
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_comments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "knowledge_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_milestones: {
        Row: {
          amount: number
          contract_id: string
          created_at: string
          due_date: string
          id: string
          invoice_number: string | null
          milestone_number: number
          notes: string | null
          paid_amount: number | null
          paid_date: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          contract_id: string
          created_at?: string
          due_date: string
          id?: string
          invoice_number?: string | null
          milestone_number?: number
          notes?: string | null
          paid_amount?: number | null
          paid_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          contract_id?: string
          created_at?: string
          due_date?: string
          id?: string
          invoice_number?: string | null
          milestone_number?: number
          notes?: string | null
          paid_amount?: number | null
          paid_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_milestones_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      pm_schedules: {
        Row: {
          asset_id: string | null
          asset_name: string
          completed_date: string | null
          contract_id: string | null
          created_at: string
          customer_id: string | null
          customer_name: string
          dispatcher_id: string | null
          dispatcher_name: string | null
          id: string
          notes: string | null
          pm_type: string
          recurrence_rule: string | null
          scheduled_date: string
          scheduled_time: string
          site_address: string | null
          status: string
          ticket_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          asset_name: string
          completed_date?: string | null
          contract_id?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name: string
          dispatcher_id?: string | null
          dispatcher_name?: string | null
          id?: string
          notes?: string | null
          pm_type?: string
          recurrence_rule?: string | null
          scheduled_date: string
          scheduled_time?: string
          site_address?: string | null
          status?: string
          ticket_id?: string | null
          updated_at?: string
        }
        Update: {
          asset_id?: string | null
          asset_name?: string
          completed_date?: string | null
          contract_id?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          dispatcher_id?: string | null
          dispatcher_name?: string | null
          id?: string
          notes?: string | null
          pm_type?: string
          recurrence_rule?: string | null
          scheduled_date?: string
          scheduled_time?: string
          site_address?: string | null
          status?: string
          ticket_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pm_schedules_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "customer_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pm_schedules_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pm_schedules_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pm_schedules_dispatcher_id_fkey"
            columns: ["dispatcher_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pm_schedules_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          brand: string | null
          brand_id: string | null
          category_id: string | null
          category_name: string | null
          created_at: string
          description: string | null
          id: string
          model_number: string | null
          name: string
          specifications: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          brand_id?: string | null
          category_id?: string | null
          category_name?: string | null
          created_at?: string
          description?: string | null
          id?: string
          model_number?: string | null
          name: string
          specifications?: string | null
          updated_at?: string
        }
        Update: {
          brand?: string | null
          brand_id?: string | null
          category_id?: string | null
          category_name?: string | null
          created_at?: string
          description?: string | null
          id?: string
          model_number?: string | null
          name?: string
          specifications?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          reports_to: string | null
          role_id: string | null
          status: string
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          phone?: string | null
          reports_to?: string | null
          role_id?: string | null
          status?: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          reports_to?: string | null
          role_id?: string | null
          status?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "user_roles_master"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          can_approve: boolean
          can_create: boolean
          can_delete: boolean
          can_edit: boolean
          can_export: boolean
          can_view: boolean
          created_at: string
          id: string
          module_key: string
          role_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          can_approve?: boolean
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_export?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          module_key: string
          role_id: string
          updated_at?: string
        }
        Update: {
          can_approve?: boolean
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_export?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          module_key?: string
          role_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "user_roles_master"
            referencedColumns: ["id"]
          },
        ]
      }
      skill_master: {
        Row: {
          brand_id: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          skill_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_id?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          skill_name: string
          updated_at?: string
        }
        Update: {
          brand_id?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          skill_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_master_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      spare_parts: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          id: string
          last_restocked: string | null
          location: string | null
          max_stock: number
          min_stock: number
          name: string
          sku: string | null
          stock_qty: number
          supplier: string | null
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_restocked?: string | null
          location?: string | null
          max_stock?: number
          min_stock?: number
          name: string
          sku?: string | null
          stock_qty?: number
          supplier?: string | null
          unit_price?: number
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          last_restocked?: string | null
          location?: string | null
          max_stock?: number
          min_stock?: number
          name?: string
          sku?: string | null
          stock_qty?: number
          supplier?: string | null
          unit_price?: number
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
        ComputedFields: never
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
      ticket_checklist_items: {
        Row: {
          checklist_id: string
          completed_at: string | null
          created_at: string
          description: string | null
          id: string
          is_required: boolean
          item_order: number
          notes: string | null
          photo_urls: string[] | null
          result: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          checklist_id: string
          completed_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_required?: boolean
          item_order?: number
          notes?: string | null
          photo_urls?: string[] | null
          result?: string | null
          title: string
        }
        Update: {
          checklist_id?: string
          completed_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_required?: boolean
          item_order?: number
          notes?: string | null
          photo_urls?: string[] | null
          result?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_checklist_items_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "ticket_checklists"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_checklists: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          status: string
          template_id: string | null
          template_name: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          status?: string
          template_id?: string | null
          template_name: string
          ticket_id: string
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          status?: string
          template_id?: string | null
          template_name?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_checklists_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "checklist_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_checklists_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_feedback: {
        Row: {
          category: string
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          feedback_text: string | null
          id: string
          rating: number
          skill_ratings: Json | null
          submitted_by: string | null
          ticket_id: string
          ticket_number: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          feedback_text?: string | null
          id?: string
          rating?: number
          skill_ratings?: Json | null
          submitted_by?: string | null
          ticket_id: string
          ticket_number?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          feedback_text?: string | null
          id?: string
          rating?: number
          skill_ratings?: Json | null
          submitted_by?: string | null
          ticket_id?: string
          ticket_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_feedback_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_milestones: {
        Row: {
          completed_date: string | null
          created_at: string
          description: string | null
          id: string
          milestone_order: number
          status: string
          target_date: string | null
          ticket_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_date?: string | null
          created_at?: string
          description?: string | null
          id?: string
          milestone_order?: number
          status?: string
          target_date?: string | null
          ticket_id: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_date?: string | null
          created_at?: string
          description?: string | null
          id?: string
          milestone_order?: number
          status?: string
          target_date?: string | null
          ticket_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_milestones_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_notes: {
        Row: {
          content: string
          created_at: string | null
          created_by: string | null
          id: string
          ticket_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          ticket_id: string
          updated_at?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          ticket_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_notes_ticket_id_fkey"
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
          closed_at: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          customer_name: string
          description: string | null
          dispatcher_id: string | null
          dispatcher_name: string | null
          engineer_id: string | null
          engineer_name: string | null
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
          support_mode: string | null
          ticket_category: string
          ticket_number: string
          ticket_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_name?: string | null
          closed_at?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name: string
          description?: string | null
          dispatcher_id?: string | null
          dispatcher_name?: string | null
          engineer_id?: string | null
          engineer_name?: string | null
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
          support_mode?: string | null
          ticket_category?: string
          ticket_number: string
          ticket_type?: string
          updated_at?: string
        }
        Update: {
          asset_name?: string | null
          closed_at?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_name?: string
          description?: string | null
          dispatcher_id?: string | null
          dispatcher_name?: string | null
          engineer_id?: string | null
          engineer_name?: string | null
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
          support_mode?: string | null
          ticket_category?: string
          ticket_number?: string
          ticket_type?: string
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
          {
            foreignKeyName: "tickets_engineer_id_fkey"
            columns: ["engineer_id"]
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
        ComputedFields: never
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
      user_roles_master: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_module_permission: {
        Args: { _action: string; _module_key: string; _user_id: string }
        Returns: boolean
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
      app_role: ["admin", "manager", "technician"],
      requisition_status: ["pending", "approved", "rejected", "fulfilled"],
    },
  },
} as const
