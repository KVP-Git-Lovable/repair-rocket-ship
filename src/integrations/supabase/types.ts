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
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      appointment_crew: {
        Row: {
          appointment_id: string
          created_at: string
          engineer_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          created_at?: string
          engineer_id: string
          id?: string
        }
        Update: {
          appointment_id?: string
          created_at?: string
          engineer_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_crew_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_crew_engineer_id_fkey"
            columns: ["engineer_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
        ]
      }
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
      asset_meter_multipliers: {
        Row: {
          asset_id: string
          created_at: string | null
          id: string
          meter_master_id: string
          multiplier: number
        }
        ComputedFields: never
        Insert: {
          asset_id: string
          created_at?: string | null
          id?: string
          meter_master_id: string
          multiplier?: number
        }
        Update: {
          asset_id?: string
          created_at?: string | null
          id?: string
          meter_master_id?: string
          multiplier?: number
        }
        Relationships: [
          {
            foreignKeyName: "asset_meter_multipliers_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_meter_multipliers_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "customer_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_meter_multipliers_meter_master_id_fkey"
            columns: ["meter_master_id"]
            isOneToOne: false
            referencedRelation: "meter_masters"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          attendance_date: string
          check_in_address: string | null
          check_in_latitude: number | null
          check_in_longitude: number | null
          check_in_photo_url: string | null
          check_in_time: string | null
          check_out_address: string | null
          check_out_latitude: number | null
          check_out_longitude: number | null
          check_out_photo_url: string | null
          check_out_time: string | null
          created_at: string
          employee_id: string | null
          face_match_score: number | null
          face_verification_status: string | null
          id: string
          notes: string | null
          status: string | null
          store_id: string | null
          total_hours: number | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attendance_date?: string
          check_in_address?: string | null
          check_in_latitude?: number | null
          check_in_longitude?: number | null
          check_in_photo_url?: string | null
          check_in_time?: string | null
          check_out_address?: string | null
          check_out_latitude?: number | null
          check_out_longitude?: number | null
          check_out_photo_url?: string | null
          check_out_time?: string | null
          created_at?: string
          employee_id?: string | null
          face_match_score?: number | null
          face_verification_status?: string | null
          id?: string
          notes?: string | null
          status?: string | null
          store_id?: string | null
          total_hours?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          attendance_date?: string
          check_in_address?: string | null
          check_in_latitude?: number | null
          check_in_longitude?: number | null
          check_in_photo_url?: string | null
          check_in_time?: string | null
          check_out_address?: string | null
          check_out_latitude?: number | null
          check_out_longitude?: number | null
          check_out_photo_url?: string | null
          check_out_time?: string | null
          created_at?: string
          employee_id?: string | null
          face_match_score?: number | null
          face_verification_status?: string | null
          id?: string
          notes?: string | null
          status?: string | null
          store_id?: string | null
          total_hours?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      candidate_documents: {
        Row: {
          candidate_id: string
          created_at: string
          document_name: string | null
          document_type: string
          file_name: string
          file_url: string
          id: string
          verified: boolean | null
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          created_at?: string
          document_name?: string | null
          document_type: string
          file_name: string
          file_url: string
          id?: string
          verified?: boolean | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          candidate_id?: string
          created_at?: string
          document_name?: string | null
          document_type?: string
          file_name?: string
          file_url?: string
          id?: string
          verified?: boolean | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidate_documents_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      candidates: {
        Row: {
          created_at: string
          current_company: string | null
          current_designation: string | null
          email: string | null
          expected_salary: number | null
          experience_years: number | null
          id: string
          name: string
          notes: string | null
          notice_period_days: number | null
          phone: string | null
          requisition_id: string | null
          resume_url: string | null
          source: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_company?: string | null
          current_designation?: string | null
          email?: string | null
          expected_salary?: number | null
          experience_years?: number | null
          id?: string
          name: string
          notes?: string | null
          notice_period_days?: number | null
          phone?: string | null
          requisition_id?: string | null
          resume_url?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_company?: string | null
          current_designation?: string | null
          email?: string | null
          expected_salary?: number | null
          experience_years?: number | null
          id?: string
          name?: string
          notes?: string | null
          notice_period_days?: number | null
          phone?: string | null
          requisition_id?: string | null
          resume_url?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidates_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "job_requisitions"
            referencedColumns: ["id"]
          },
        ]
      }
      case_closures: {
        Row: {
          closed_at: string
          closed_by: string | null
          closed_remotely: boolean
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
          signature_data: string | null
          signed_at: string | null
          signed_by_name: string | null
          ticket_id: string
          ticket_number: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string
          closed_by?: string | null
          closed_remotely?: boolean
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
          signature_data?: string | null
          signed_at?: string | null
          signed_by_name?: string | null
          ticket_id: string
          ticket_number?: string | null
        }
        Update: {
          closed_at?: string
          closed_by?: string | null
          closed_remotely?: boolean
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
          signature_data?: string | null
          signed_at?: string | null
          signed_by_name?: string | null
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
      consumption_logs: {
        Row: {
          consumed_by: string | null
          consumption_date: string
          created_at: string
          id: string
          item_id: string
          logged_by: string
          purpose: string
          quantity: number
          store_id: string
        }
        ComputedFields: never
        Insert: {
          consumed_by?: string | null
          consumption_date?: string
          created_at?: string
          id?: string
          item_id: string
          logged_by: string
          purpose: string
          quantity: number
          store_id: string
        }
        Update: {
          consumed_by?: string | null
          consumption_date?: string
          created_at?: string
          id?: string
          item_id?: string
          logged_by?: string
          purpose?: string
          quantity?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consumption_logs_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumption_logs_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consumption_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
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
            referencedRelation: "assets"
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
            referencedRelation: "inventory_items"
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
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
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
      customer_contacts: {
        Row: {
          created_at: string
          customer_id: string
          designation: string | null
          email: string | null
          id: string
          is_primary: boolean
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          designation?: string | null
          email?: string | null
          id?: string
          is_primary?: boolean
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          designation?: string | null
          email?: string | null
          id?: string
          is_primary?: boolean
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_contacts_customer_id_fkey"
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
      employee_attachments: {
        Row: {
          created_at: string
          description: string | null
          employee_id: string
          file_name: string
          file_type: string | null
          file_url: string
          id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          employee_id: string
          file_name: string
          file_type?: string | null
          file_url: string
          id?: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          employee_id?: string
          file_name?: string
          file_type?: string | null
          file_url?: string
          id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_attachments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_feedback: {
        Row: {
          created_at: string
          employee_id: string | null
          feedback_date: string
          feedback_text: string | null
          feedback_type: string
          id: string
          rating: number
          reviewer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_id?: string | null
          feedback_date?: string
          feedback_text?: string | null
          feedback_type?: string
          id?: string
          rating: number
          reviewer_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          employee_id?: string | null
          feedback_date?: string
          feedback_text?: string | null
          feedback_type?: string
          id?: string
          rating?: number
          reviewer_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_feedback_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_feedback_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_offboarding: {
        Row: {
          assets_returned: boolean | null
          created_at: string
          employee_id: string
          exit_interview_date: string | null
          exit_interview_done: boolean | null
          exit_interview_notes: string | null
          final_settlement_amount: number | null
          final_settlement_status: string | null
          handover_status: string | null
          handover_to: string | null
          id: string
          id_card_returned: boolean | null
          it_access_revoked: boolean | null
          knowledge_transfer_done: boolean | null
          last_working_date: string | null
          notes: string | null
          processed_by: string | null
          reason: string
          rehire_eligible: boolean | null
          rehire_notes: string | null
          resignation_date: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assets_returned?: boolean | null
          created_at?: string
          employee_id: string
          exit_interview_date?: string | null
          exit_interview_done?: boolean | null
          exit_interview_notes?: string | null
          final_settlement_amount?: number | null
          final_settlement_status?: string | null
          handover_status?: string | null
          handover_to?: string | null
          id?: string
          id_card_returned?: boolean | null
          it_access_revoked?: boolean | null
          knowledge_transfer_done?: boolean | null
          last_working_date?: string | null
          notes?: string | null
          processed_by?: string | null
          reason: string
          rehire_eligible?: boolean | null
          rehire_notes?: string | null
          resignation_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          assets_returned?: boolean | null
          created_at?: string
          employee_id?: string
          exit_interview_date?: string | null
          exit_interview_done?: boolean | null
          exit_interview_notes?: string | null
          final_settlement_amount?: number | null
          final_settlement_status?: string | null
          handover_status?: string | null
          handover_to?: string | null
          id?: string
          id_card_returned?: boolean | null
          it_access_revoked?: boolean | null
          knowledge_transfer_done?: boolean | null
          last_working_date?: string | null
          notes?: string | null
          processed_by?: string | null
          reason?: string
          rehire_eligible?: boolean | null
          rehire_notes?: string | null
          resignation_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_offboarding_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_performance_records: {
        Row: {
          created_at: string
          employee_id: string
          id: string
          rating: number
          review_date: string
          review_period: string | null
          review_text: string | null
          reviewer_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_id: string
          id?: string
          rating: number
          review_date?: string
          review_period?: string | null
          review_text?: string | null
          reviewer_name: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          id?: string
          rating?: number
          review_date?: string
          review_period?: string | null
          review_text?: string | null
          reviewer_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_performance_records_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_transfer_history: {
        Row: {
          created_at: string
          effective_date: string
          employee_id: string
          from_department: string | null
          from_position: string | null
          from_store_id: string | null
          id: string
          notes: string | null
          reason: string | null
          to_department: string | null
          to_position: string | null
          to_store_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effective_date?: string
          employee_id: string
          from_department?: string | null
          from_position?: string | null
          from_store_id?: string | null
          id?: string
          notes?: string | null
          reason?: string | null
          to_department?: string | null
          to_position?: string | null
          to_store_id?: string | null
        }
        Update: {
          created_at?: string
          effective_date?: string
          employee_id?: string
          from_department?: string | null
          from_position?: string | null
          from_store_id?: string | null
          id?: string
          notes?: string | null
          reason?: string | null
          to_department?: string | null
          to_position?: string | null
          to_store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employee_transfer_history_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_transfer_history_from_store_id_fkey"
            columns: ["from_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_transfer_history_to_store_id_fkey"
            columns: ["to_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          aadhar_number: string | null
          aspiration: string | null
          blood_group: string | null
          created_at: string
          current_address: string | null
          date_of_birth: string | null
          department: string
          education_level: string | null
          email: string
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          emergency_contact_relation: string | null
          experience_years: number | null
          face_baseline_url: string | null
          gender: string | null
          id: string
          join_date: string
          manager_id: string | null
          name: string
          onboarding_approved_at: string | null
          onboarding_approved_by: string | null
          onboarding_status: string | null
          pan_number: string | null
          permanent_address: string | null
          phone: string
          photo_url: string | null
          position: string
          previous_experience: string | null
          status: string
          store_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          aadhar_number?: string | null
          aspiration?: string | null
          blood_group?: string | null
          created_at?: string
          current_address?: string | null
          date_of_birth?: string | null
          department: string
          education_level?: string | null
          email: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          experience_years?: number | null
          face_baseline_url?: string | null
          gender?: string | null
          id?: string
          join_date: string
          manager_id?: string | null
          name: string
          onboarding_approved_at?: string | null
          onboarding_approved_by?: string | null
          onboarding_status?: string | null
          pan_number?: string | null
          permanent_address?: string | null
          phone: string
          photo_url?: string | null
          position: string
          previous_experience?: string | null
          status?: string
          store_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          aadhar_number?: string | null
          aspiration?: string | null
          blood_group?: string | null
          created_at?: string
          current_address?: string | null
          date_of_birth?: string | null
          department?: string
          education_level?: string | null
          email?: string
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          experience_years?: number | null
          face_baseline_url?: string | null
          gender?: string | null
          id?: string
          join_date?: string
          manager_id?: string | null
          name?: string
          onboarding_approved_at?: string | null
          onboarding_approved_by?: string | null
          onboarding_status?: string | null
          pan_number?: string | null
          permanent_address?: string | null
          phone?: string
          photo_url?: string | null
          position?: string
          previous_experience?: string | null
          status?: string
          store_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
          recommended_parts: NonNullable<Json>
          resolution_notes: string | null
          status: string
          ticket_id: string
          ticket_number: string | null
          triage_notes: string | null
          triage_outcome: string | null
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
          recommended_parts?: NonNullable<Json>
          resolution_notes?: string | null
          status?: string
          ticket_id: string
          ticket_number?: string | null
          triage_notes?: string | null
          triage_outcome?: string | null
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
          recommended_parts?: NonNullable<Json>
          resolution_notes?: string | null
          status?: string
          ticket_id?: string
          ticket_number?: string | null
          triage_notes?: string | null
          triage_outcome?: string | null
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
      grn: {
        Row: {
          created_at: string
          grn_number: string
          id: string
          manager_comments: string | null
          manager_decision: string | null
          manager_decision_at: string | null
          manager_decision_by: string | null
          notes: string | null
          qa_notes: string | null
          qa_overall_result: string | null
          qa_performed_at: string | null
          qa_performed_by: string | null
          qa_status: string
          received_at: string
          received_by: string
          received_by_user_id: string | null
          requires_manager_review: boolean
          requisition_id: string | null
          return_to_vendor_flagged: boolean
          return_to_vendor_quantity: number | null
          return_to_vendor_reason: string | null
          status: string
          store_id: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grn_number: string
          id?: string
          manager_comments?: string | null
          manager_decision?: string | null
          manager_decision_at?: string | null
          manager_decision_by?: string | null
          notes?: string | null
          qa_notes?: string | null
          qa_overall_result?: string | null
          qa_performed_at?: string | null
          qa_performed_by?: string | null
          qa_status?: string
          received_at?: string
          received_by: string
          received_by_user_id?: string | null
          requires_manager_review?: boolean
          requisition_id?: string | null
          return_to_vendor_flagged?: boolean
          return_to_vendor_quantity?: number | null
          return_to_vendor_reason?: string | null
          status?: string
          store_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          grn_number?: string
          id?: string
          manager_comments?: string | null
          manager_decision?: string | null
          manager_decision_at?: string | null
          manager_decision_by?: string | null
          notes?: string | null
          qa_notes?: string | null
          qa_overall_result?: string | null
          qa_performed_at?: string | null
          qa_performed_by?: string | null
          qa_status?: string
          received_at?: string
          received_by?: string
          received_by_user_id?: string | null
          requires_manager_review?: boolean
          requisition_id?: string | null
          return_to_vendor_flagged?: boolean
          return_to_vendor_quantity?: number | null
          return_to_vendor_reason?: string | null
          status?: string
          store_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "grn_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "requisitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      grn_line_items: {
        Row: {
          accepted_quantity: number
          batch_number: string | null
          created_at: string
          expected_quantity: number
          expiry_date: string | null
          grn_id: string
          id: string
          inventory_item_id: string | null
          item_name: string
          notes: string | null
          qa_status: string
          received_quantity: number
          rejected_quantity: number
          rejection_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_quantity?: number
          batch_number?: string | null
          created_at?: string
          expected_quantity?: number
          expiry_date?: string | null
          grn_id: string
          id?: string
          inventory_item_id?: string | null
          item_name: string
          notes?: string | null
          qa_status?: string
          received_quantity?: number
          rejected_quantity?: number
          rejection_reason?: string | null
          updated_at?: string
        }
        Update: {
          accepted_quantity?: number
          batch_number?: string | null
          created_at?: string
          expected_quantity?: number
          expiry_date?: string | null
          grn_id?: string
          id?: string
          inventory_item_id?: string | null
          item_name?: string
          notes?: string | null
          qa_status?: string
          received_quantity?: number
          rejected_quantity?: number
          rejection_reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grn_line_items_grn_id_fkey"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "grn"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_line_items_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_line_items_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
        ]
      }
      grn_qa_criteria: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          is_mandatory: boolean
          name: string
          sort_order: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_mandatory?: boolean
          name: string
          sort_order?: number
          status?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_mandatory?: boolean
          name?: string
          sort_order?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      grn_qa_results: {
        Row: {
          checked_at: string | null
          checked_by: string | null
          created_at: string
          criteria_id: string
          grn_id: string
          id: string
          remarks: string | null
          result: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          criteria_id: string
          grn_id: string
          id?: string
          remarks?: string | null
          result?: string
        }
        Update: {
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          criteria_id?: string
          grn_id?: string
          id?: string
          remarks?: string | null
          result?: string
        }
        Relationships: [
          {
            foreignKeyName: "grn_qa_results_criteria_id_fkey"
            columns: ["criteria_id"]
            isOneToOne: false
            referencedRelation: "grn_qa_criteria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grn_qa_results_grn_id_fkey"
            columns: ["grn_id"]
            isOneToOne: false
            referencedRelation: "grn"
            referencedColumns: ["id"]
          },
        ]
      }
      holidays: {
        Row: {
          created_at: string
          date: string
          id: string
          is_optional: boolean
          name: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          is_optional?: boolean
          name: string
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          is_optional?: boolean
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      interview_rounds: {
        Row: {
          candidate_id: string
          created_at: string
          duration_minutes: number | null
          feedback: string | null
          id: string
          interviewer_id: string | null
          interviewer_name: string | null
          rating: number | null
          recommendation: string | null
          round_number: number
          round_type: string
          scheduled_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          created_at?: string
          duration_minutes?: number | null
          feedback?: string | null
          id?: string
          interviewer_id?: string | null
          interviewer_name?: string | null
          rating?: number | null
          recommendation?: string | null
          round_number?: number
          round_type?: string
          scheduled_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          candidate_id?: string
          created_at?: string
          duration_minutes?: number | null
          feedback?: string | null
          id?: string
          interviewer_id?: string | null
          interviewer_name?: string | null
          rating?: number | null
          recommendation?: string | null
          round_number?: number
          round_type?: string
          scheduled_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_rounds_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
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
      job_requisitions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          department: string
          description: string | null
          id: string
          number_of_openings: number
          position: string
          priority: string
          requested_by: string | null
          requirements: string | null
          salary_range_max: number | null
          salary_range_min: number | null
          status: string
          store_id: string | null
          target_join_date: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          department: string
          description?: string | null
          id?: string
          number_of_openings?: number
          position: string
          priority?: string
          requested_by?: string | null
          requirements?: string | null
          salary_range_max?: number | null
          salary_range_min?: number | null
          status?: string
          store_id?: string | null
          target_join_date?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          department?: string
          description?: string | null
          id?: string
          number_of_openings?: number
          position?: string
          priority?: string
          requested_by?: string | null
          requirements?: string | null
          salary_range_max?: number | null
          salary_range_min?: number | null
          status?: string
          store_id?: string | null
          target_join_date?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_requisitions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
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
      learning_enrollments: {
        Row: {
          completed_at: string | null
          employee_id: string
          enrolled_at: string
          id: string
          learning_path_id: string
          progress_percent: number
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          employee_id: string
          enrolled_at?: string
          id?: string
          learning_path_id: string
          progress_percent?: number
          status?: string
        }
        Update: {
          completed_at?: string | null
          employee_id?: string
          enrolled_at?: string
          id?: string
          learning_path_id?: string
          progress_percent?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_enrollments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_enrollments_learning_path_id_fkey"
            columns: ["learning_path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_module_questions: {
        Row: {
          correct_answer: number
          created_at: string
          id: string
          module_id: string
          options: NonNullable<Json>
          question: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          correct_answer?: number
          created_at?: string
          id?: string
          module_id: string
          options?: NonNullable<Json>
          question: string
          sort_order?: number
        }
        Update: {
          correct_answer?: number
          created_at?: string
          id?: string
          module_id?: string
          options?: NonNullable<Json>
          question?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "learning_module_questions_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_modules: {
        Row: {
          content_text: string | null
          content_type: string
          content_url: string | null
          created_at: string
          duration_minutes: number | null
          id: string
          sort_order: number
          title: string
          trail_id: string
        }
        ComputedFields: never
        Insert: {
          content_text?: string | null
          content_type?: string
          content_url?: string | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          sort_order?: number
          title: string
          trail_id: string
        }
        Update: {
          content_text?: string | null
          content_type?: string
          content_url?: string | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          sort_order?: number
          title?: string
          trail_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_modules_trail_id_fkey"
            columns: ["trail_id"]
            isOneToOne: false
            referencedRelation: "learning_path_trails"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_path_roles: {
        Row: {
          created_at: string
          id: string
          learning_path_id: string
          role_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          learning_path_id: string
          role_name: string
        }
        Update: {
          created_at?: string
          id?: string
          learning_path_id?: string
          role_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_path_roles_learning_path_id_fkey"
            columns: ["learning_path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_path_trails: {
        Row: {
          created_at: string
          description: string | null
          id: string
          learning_path_id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          learning_path_id: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          learning_path_id?: string
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "learning_path_trails_learning_path_id_fkey"
            columns: ["learning_path_id"]
            isOneToOne: false
            referencedRelation: "learning_paths"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_paths: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      leave_balances: {
        Row: {
          available: number | null
          created_at: string
          employee_id: string | null
          granted: number | null
          id: string
          lapsed: number | null
          leave_type_id: string
          opening_balance: number | null
          pending: number | null
          updated_at: string
          used: number | null
          user_id: string | null
          year: number
        }
        ComputedFields: never
        Insert: {
          available?: never
          created_at?: string
          employee_id?: string | null
          granted?: number | null
          id?: string
          lapsed?: number | null
          leave_type_id: string
          opening_balance?: number | null
          pending?: number | null
          updated_at?: string
          used?: number | null
          user_id?: string | null
          year: number
        }
        Update: {
          available?: never
          created_at?: string
          employee_id?: string | null
          granted?: number | null
          id?: string
          lapsed?: number | null
          leave_type_id?: string
          opening_balance?: number | null
          pending?: number | null
          updated_at?: string
          used?: number | null
          user_id?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "leave_balances_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_balances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          days_count: number
          employee_id: string | null
          from_date: string
          half_day_type: string | null
          id: string
          leave_type_id: string
          reason: string | null
          rejection_reason: string | null
          status: string | null
          to_date: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          days_count: number
          employee_id?: string | null
          from_date: string
          half_day_type?: string | null
          id?: string
          leave_type_id: string
          reason?: string | null
          rejection_reason?: string | null
          status?: string | null
          to_date: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          days_count?: number
          employee_id?: string | null
          from_date?: string
          half_day_type?: string | null
          id?: string
          leave_type_id?: string
          reason?: string | null
          rejection_reason?: string | null
          status?: string | null
          to_date?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_types: {
        Row: {
          carry_forward: boolean | null
          code: string | null
          created_at: string
          description: string | null
          id: string
          is_paid: boolean | null
          max_carry_forward: number | null
          max_per_year: number | null
          min_notice_days: number | null
          name: string
          requires_approval: boolean | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          carry_forward?: boolean | null
          code?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_paid?: boolean | null
          max_carry_forward?: number | null
          max_per_year?: number | null
          min_notice_days?: number | null
          name: string
          requires_approval?: boolean | null
          status?: string | null
        }
        Update: {
          carry_forward?: boolean | null
          code?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_paid?: boolean | null
          max_carry_forward?: number | null
          max_per_year?: number | null
          min_notice_days?: number | null
          name?: string
          requires_approval?: boolean | null
          status?: string | null
        }
        Relationships: []
      }
      manager_feedback_entries: {
        Row: {
          created_at: string
          employee_id: string
          feedback_date: string
          feedback_text: string | null
          feedback_type: string
          given_by: string | null
          id: string
          rating: number | null
          review_cycle: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          employee_id: string
          feedback_date?: string
          feedback_text?: string | null
          feedback_type?: string
          given_by?: string | null
          id?: string
          rating?: number | null
          review_cycle: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          feedback_date?: string
          feedback_text?: string | null
          feedback_type?: string
          given_by?: string | null
          id?: string
          rating?: number | null
          review_cycle?: string
        }
        Relationships: [
          {
            foreignKeyName: "manager_feedback_entries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      meter_master_store_mf: {
        Row: {
          created_at: string | null
          end_date: string | null
          id: string
          meter_master_id: string
          multiplication_factor: number
          reading_parameter_index: number
          start_date: string
          status: string
          store_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          end_date?: string | null
          id?: string
          meter_master_id: string
          multiplication_factor?: number
          reading_parameter_index?: number
          start_date: string
          status?: string
          store_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          end_date?: string | null
          id?: string
          meter_master_id?: string
          multiplication_factor?: number
          reading_parameter_index?: number
          start_date?: string
          status?: string
          store_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meter_master_store_mf_meter_master_id_fkey"
            columns: ["meter_master_id"]
            isOneToOne: false
            referencedRelation: "meter_masters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meter_master_store_mf_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      meter_masters: {
        Row: {
          created_at: string
          created_by: string
          details_to_capture: string
          id: string
          last_modified_at: string
          last_modified_by: string
          name: string
          reading_parameter_count: number
          reading_parameter_multipliers: number[]
          reading_parameters: string[]
          store_wise_mf: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          details_to_capture?: string
          id?: string
          last_modified_at?: string
          last_modified_by?: string
          name: string
          reading_parameter_count?: number
          reading_parameter_multipliers?: number[]
          reading_parameters?: string[]
          store_wise_mf?: boolean
        }
        Update: {
          created_at?: string
          created_by?: string
          details_to_capture?: string
          id?: string
          last_modified_at?: string
          last_modified_by?: string
          name?: string
          reading_parameter_count?: number
          reading_parameter_multipliers?: number[]
          reading_parameters?: string[]
          store_wise_mf?: boolean
        }
        Relationships: []
      }
      offer_letters: {
        Row: {
          candidate_id: string
          created_at: string
          expiry_date: string | null
          id: string
          joining_date: string | null
          notes: string | null
          offer_date: string
          offer_letter_url: string | null
          offered_department: string
          offered_position: string
          offered_salary: number | null
          requisition_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          created_at?: string
          expiry_date?: string | null
          id?: string
          joining_date?: string | null
          notes?: string | null
          offer_date?: string
          offer_letter_url?: string | null
          offered_department: string
          offered_position: string
          offered_salary?: number | null
          requisition_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          candidate_id?: string
          created_at?: string
          expiry_date?: string | null
          id?: string
          joining_date?: string | null
          notes?: string | null
          offer_date?: string
          offer_letter_url?: string | null
          offered_department?: string
          offered_position?: string
          offered_salary?: number | null
          requisition_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_letters_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_letters_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "job_requisitions"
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
      performance_goals: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          employee_id: string
          goal_title: string
          id: string
          manager_comments: string | null
          manager_rating: number | null
          review_cycle: string
          self_comments: string | null
          self_rating: number | null
          status: string
          target_date: string | null
          updated_at: string
          weightage: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          employee_id: string
          goal_title: string
          id?: string
          manager_comments?: string | null
          manager_rating?: number | null
          review_cycle: string
          self_comments?: string | null
          self_rating?: number | null
          status?: string
          target_date?: string | null
          updated_at?: string
          weightage?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          employee_id?: string
          goal_title?: string
          id?: string
          manager_comments?: string | null
          manager_rating?: number | null
          review_cycle?: string
          self_comments?: string | null
          self_rating?: number | null
          status?: string
          target_date?: string | null
          updated_at?: string
          weightage?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "performance_goals_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_reviews: {
        Row: {
          acknowledged_at: string | null
          career_interests: string | null
          competency_score: number | null
          created_at: string
          employee_comments: string | null
          employee_id: string
          id: string
          kra_achievement: number | null
          next_steps: string | null
          overall_rating: number | null
          promotion_potential: string | null
          ranking_in_team: number | null
          review_date: string | null
          review_period_end: string
          review_period_start: string
          reviewed_by: string
          status: string | null
          strengths: string | null
          training_needs: string | null
          updated_at: string
          weaknesses: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          career_interests?: string | null
          competency_score?: number | null
          created_at?: string
          employee_comments?: string | null
          employee_id: string
          id?: string
          kra_achievement?: number | null
          next_steps?: string | null
          overall_rating?: number | null
          promotion_potential?: string | null
          ranking_in_team?: number | null
          review_date?: string | null
          review_period_end: string
          review_period_start: string
          reviewed_by: string
          status?: string | null
          strengths?: string | null
          training_needs?: string | null
          updated_at?: string
          weaknesses?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          career_interests?: string | null
          competency_score?: number | null
          created_at?: string
          employee_comments?: string | null
          employee_id?: string
          id?: string
          kra_achievement?: number | null
          next_steps?: string | null
          overall_rating?: number | null
          promotion_potential?: string | null
          ranking_in_team?: number | null
          review_date?: string | null
          review_period_end?: string
          review_period_start?: string
          reviewed_by?: string
          status?: string | null
          strengths?: string | null
          training_needs?: string | null
          updated_at?: string
          weaknesses?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "performance_reviews_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      planogram_stores: {
        Row: {
          created_at: string | null
          id: string
          planogram_id: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          planogram_id: string
          store_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          planogram_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "planogram_stores_planogram_id_fkey"
            columns: ["planogram_id"]
            isOneToOne: false
            referencedRelation: "planograms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planogram_stores_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      planograms: {
        Row: {
          assigned_to_user_id: string | null
          created_at: string
          created_by: string
          deadline: string | null
          description: string | null
          frequency: string | null
          id: string
          image_url: string
          schedule_date: string | null
          schedule_day_of_month: number | null
          schedule_day_of_week: number | null
          schedule_days_of_week: number[] | null
          schedule_time: string | null
          schedule_week_of_month: number | null
          status: string
          title: string
          updated_at: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          assigned_to_user_id?: string | null
          created_at?: string
          created_by: string
          deadline?: string | null
          description?: string | null
          frequency?: string | null
          id?: string
          image_url: string
          schedule_date?: string | null
          schedule_day_of_month?: number | null
          schedule_day_of_week?: number | null
          schedule_days_of_week?: number[] | null
          schedule_time?: string | null
          schedule_week_of_month?: number | null
          status?: string
          title: string
          updated_at?: string
          zone: string
        }
        Update: {
          assigned_to_user_id?: string | null
          created_at?: string
          created_by?: string
          deadline?: string | null
          description?: string | null
          frequency?: string | null
          id?: string
          image_url?: string
          schedule_date?: string | null
          schedule_day_of_month?: number | null
          schedule_day_of_week?: number | null
          schedule_days_of_week?: number[] | null
          schedule_time?: string | null
          schedule_week_of_month?: number | null
          status?: string
          title?: string
          updated_at?: string
          zone?: string
        }
        Relationships: [
          {
            foreignKeyName: "planograms_assigned_to_user_id_fkey"
            columns: ["assigned_to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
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
          face_baseline_url: string | null
          full_name: string
          id: string
          phone: string | null
          profile_photo_url: string | null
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
          face_baseline_url?: string | null
          full_name?: string
          id: string
          phone?: string | null
          profile_photo_url?: string | null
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
          face_baseline_url?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          profile_photo_url?: string | null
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
      reason_codes: {
        Row: {
          accounting_impact: string
          category: string
          code: string
          created_at: string
          id: string
          name: string
          requires_approval: boolean | null
          status: string
        }
        ComputedFields: never
        Insert: {
          accounting_impact: string
          category: string
          code: string
          created_at?: string
          id?: string
          name: string
          requires_approval?: boolean | null
          status?: string
        }
        Update: {
          accounting_impact?: string
          category?: string
          code?: string
          created_at?: string
          id?: string
          name?: string
          requires_approval?: boolean | null
          status?: string
        }
        Relationships: []
      }
      requisition_items: {
        Row: {
          created_at: string
          id: string
          item_id: string
          quantity_approved: number | null
          quantity_received: number | null
          quantity_requested: number
          quantity_shipped: number | null
          requisition_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          quantity_approved?: number | null
          quantity_received?: number | null
          quantity_requested: number
          quantity_shipped?: number | null
          requisition_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          quantity_approved?: number | null
          quantity_received?: number | null
          quantity_requested?: number
          quantity_shipped?: number | null
          requisition_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "requisition_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requisition_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requisition_items_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "requisitions"
            referencedColumns: ["id"]
          },
        ]
      }
      requisition_store_allocations: {
        Row: {
          created_at: string
          filled_count: number
          id: string
          positions_count: number
          requisition_id: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filled_count?: number
          id?: string
          positions_count?: number
          requisition_id: string
          store_id: string
        }
        Update: {
          created_at?: string
          filled_count?: number
          id?: string
          positions_count?: number
          requisition_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "requisition_store_allocations_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "job_requisitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requisition_store_allocations_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      requisitions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          notes: string | null
          priority: string
          requested_at: string
          requested_by: string
          required_by: string | null
          requisition_number: string
          source_warehouse_id: string | null
          status: string
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          priority?: string
          requested_at?: string
          requested_by: string
          required_by?: string | null
          requisition_number: string
          source_warehouse_id?: string | null
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          priority?: string
          requested_at?: string
          requested_by?: string
          required_by?: string | null
          requisition_number?: string
          source_warehouse_id?: string | null
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "requisitions_source_warehouse_id_fkey"
            columns: ["source_warehouse_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requisitions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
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
      rtv: {
        Row: {
          approved_by: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          id: string
          notes: string | null
          reason: string
          rtv_number: string
          shipped_at: string | null
          status: string
          store_id: string | null
          total_value: number
          vendor_id: string | null
          warehouse_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          notes?: string | null
          reason: string
          rtv_number: string
          shipped_at?: string | null
          status?: string
          store_id?: string | null
          total_value?: number
          vendor_id?: string | null
          warehouse_id?: string | null
        }
        Update: {
          approved_by?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          notes?: string | null
          reason?: string
          rtv_number?: string
          shipped_at?: string | null
          status?: string
          store_id?: string | null
          total_value?: number
          vendor_id?: string | null
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rtv_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rtv_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rtv_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      rtv_items: {
        Row: {
          batch_number: string | null
          created_at: string
          id: string
          item_id: string
          quantity: number
          reason: string
          rtv_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          batch_number?: string | null
          created_at?: string
          id?: string
          item_id: string
          quantity: number
          reason: string
          rtv_id: string
          unit_cost?: number
        }
        Update: {
          batch_number?: string | null
          created_at?: string
          id?: string
          item_id?: string
          quantity?: number
          reason?: string
          rtv_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "rtv_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rtv_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rtv_items_rtv_id_fkey"
            columns: ["rtv_id"]
            isOneToOne: false
            referencedRelation: "rtv"
            referencedColumns: ["id"]
          },
        ]
      }
      service_photos: {
        Row: {
          created_at: string
          file_url: string
          id: string
          stage: string
          storage_path: string
          ticket_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_url: string
          id?: string
          stage: string
          storage_path: string
          ticket_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_url?: string
          id?: string
          stage?: string
          storage_path?: string
          ticket_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "service_photos_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      service_territories: {
        Row: {
          cities: string[]
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
          working_days: string
          working_hours: string
        }
        ComputedFields: never
        Insert: {
          cities?: string[]
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          working_days?: string
          working_hours?: string
        }
        Update: {
          cities?: string[]
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          working_days?: string
          working_hours?: string
        }
        Relationships: []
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
          barcode: string | null
          category: string
          created_at: string
          created_by: string | null
          expiry_tracking: boolean
          id: string
          last_restocked: string | null
          location: string | null
          max_stock: number
          min_stock: number
          name: string
          product_id: string | null
          rate_validity_date: string | null
          rate_validity_days: number | null
          selling_price: number
          sku: string | null
          status: string
          stock_qty: number
          supplier: string | null
          unit: string
          unit_price: number
          updated_at: string
          vendor_id: string | null
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          expiry_tracking?: boolean
          id?: string
          last_restocked?: string | null
          location?: string | null
          max_stock?: number
          min_stock?: number
          name: string
          product_id?: string | null
          rate_validity_date?: string | null
          rate_validity_days?: number | null
          selling_price?: number
          sku?: string | null
          status?: string
          stock_qty?: number
          supplier?: string | null
          unit?: string
          unit_price?: number
          updated_at?: string
          vendor_id?: string | null
        }
        Update: {
          barcode?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          expiry_tracking?: boolean
          id?: string
          last_restocked?: string | null
          location?: string | null
          max_stock?: number
          min_stock?: number
          name?: string
          product_id?: string | null
          rate_validity_date?: string | null
          rate_validity_days?: number | null
          selling_price?: number
          sku?: string | null
          status?: string
          stock_qty?: number
          supplier?: string | null
          unit?: string
          unit_price?: number
          updated_at?: string
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "spare_parts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spare_parts_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_adjustments: {
        Row: {
          adjustment_number: string
          adjustment_type: string
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string
          id: string
          item_id: string
          notes: string | null
          physical_quantity: number
          reason_code_id: string
          status: string
          store_id: string | null
          system_quantity: number
          total_value: number
          unit_cost: number
          variance: number
          warehouse_id: string | null
        }
        ComputedFields: never
        Insert: {
          adjustment_number: string
          adjustment_type: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by: string
          id?: string
          item_id: string
          notes?: string | null
          physical_quantity: number
          reason_code_id: string
          status?: string
          store_id?: string | null
          system_quantity: number
          total_value?: number
          unit_cost?: number
          variance: number
          warehouse_id?: string | null
        }
        Update: {
          adjustment_number?: string
          adjustment_type?: string
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string
          id?: string
          item_id?: string
          notes?: string | null
          physical_quantity?: number
          reason_code_id?: string
          status?: string
          store_id?: string | null
          system_quantity?: number
          total_value?: number
          unit_cost?: number
          variance?: number
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_adjustments_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_adjustments_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_adjustments_reason_code_id_fkey"
            columns: ["reason_code_id"]
            isOneToOne: false
            referencedRelation: "reason_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_adjustments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_adjustments_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_ledger: {
        Row: {
          batch_number: string | null
          created_at: string
          created_by: string
          expiry_date: string | null
          id: string
          item_id: string
          location_id: string
          location_type: string
          notes: string | null
          quantity_change: number
          reference_id: string | null
          reference_type: string | null
          transaction_type: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          batch_number?: string | null
          created_at?: string
          created_by?: string
          expiry_date?: string | null
          id?: string
          item_id: string
          location_id: string
          location_type?: string
          notes?: string | null
          quantity_change: number
          reference_id?: string | null
          reference_type?: string | null
          transaction_type: string
          unit_cost?: number
        }
        Update: {
          batch_number?: string | null
          created_at?: string
          created_by?: string
          expiry_date?: string | null
          id?: string
          item_id?: string
          location_id?: string
          location_type?: string
          notes?: string | null
          quantity_change?: number
          reference_id?: string | null
          reference_type?: string | null
          transaction_type?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_ledger_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_ledger_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_ledger_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_transfer_items: {
        Row: {
          created_at: string
          id: string
          item_id: string
          notes: string | null
          quantity_approved: number | null
          quantity_received: number | null
          quantity_requested: number
          quantity_sent: number | null
          transfer_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          notes?: string | null
          quantity_approved?: number | null
          quantity_received?: number | null
          quantity_requested: number
          quantity_sent?: number | null
          transfer_id: string
          unit_cost?: number
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          notes?: string | null
          quantity_approved?: number | null
          quantity_received?: number | null
          quantity_requested?: number
          quantity_sent?: number | null
          transfer_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_transfer_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_transfer_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_transfer_items_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "store_transfers"
            referencedColumns: ["id"]
          },
        ]
      }
      store_transfers: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          dispatched_at: string | null
          from_store_id: string
          id: string
          notes: string | null
          priority: string
          received_at: string | null
          received_by: string | null
          requested_at: string
          requested_by: string
          status: string
          to_store_id: string
          transfer_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          dispatched_at?: string | null
          from_store_id: string
          id?: string
          notes?: string | null
          priority?: string
          received_at?: string | null
          received_by?: string | null
          requested_at?: string
          requested_by: string
          status?: string
          to_store_id: string
          transfer_number: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          dispatched_at?: string | null
          from_store_id?: string
          id?: string
          notes?: string | null
          priority?: string
          received_at?: string | null
          received_by?: string | null
          requested_at?: string
          requested_by?: string
          status?: string
          to_store_id?: string
          transfer_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_transfers_from_store_id_fkey"
            columns: ["from_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_transfers_to_store_id_fkey"
            columns: ["to_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          customer_id: string | null
          id: string
          is_restricted: boolean
          location_type: string
          manager: string | null
          name: string
          phone: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          is_restricted?: boolean
          location_type?: string
          manager?: string | null
          name: string
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          customer_id?: string | null
          id?: string
          is_restricted?: boolean
          location_type?: string
          manager?: string | null
          name?: string
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stores_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      territory_members: {
        Row: {
          created_at: string
          end_date: string | null
          engineer_id: string
          id: string
          membership_type: string
          start_date: string | null
          territory_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date?: string | null
          engineer_id: string
          id?: string
          membership_type?: string
          start_date?: string | null
          territory_id: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          engineer_id?: string
          id?: string
          membership_type?: string
          start_date?: string | null
          territory_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "territory_members_engineer_id_fkey"
            columns: ["engineer_id"]
            isOneToOne: false
            referencedRelation: "dispatchers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "territory_members_territory_id_fkey"
            columns: ["territory_id"]
            isOneToOne: false
            referencedRelation: "service_territories"
            referencedColumns: ["id"]
          },
        ]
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
      ticket_line_items: {
        Row: {
          bag_usage_id: string | null
          billed_amount: number | null
          coverage_override: string | null
          created_at: string
          created_by: string | null
          description: string
          id: string
          invoice_id: string | null
          line_type: string
          quantity: number
          spare_part_id: string | null
          ticket_id: string
          unit_price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bag_usage_id?: string | null
          billed_amount?: number | null
          coverage_override?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          invoice_id?: string | null
          line_type: string
          quantity: number
          spare_part_id?: string | null
          ticket_id: string
          unit_price?: number
          updated_at?: string
        }
        Update: {
          bag_usage_id?: string | null
          billed_amount?: number | null
          coverage_override?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          invoice_id?: string | null
          line_type?: string
          quantity?: number
          spare_part_id?: string | null
          ticket_id?: string
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_line_items_bag_usage_id_fkey"
            columns: ["bag_usage_id"]
            isOneToOne: true
            referencedRelation: "bag_usage_log"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_line_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_line_items_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_line_items_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_line_items_ticket_id_fkey"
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
          contract_id: string | null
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
          resolution_due_at: string | null
          resolution_notes: string | null
          responded_at: string | null
          response_due_at: string | null
          scheduled_date: string | null
          sla: string | null
          sla_source: string | null
          sla_working_days: string | null
          sla_working_hours: string | null
          source: string | null
          status: string
          support_mode: string | null
          ticket_category: string
          ticket_number: string
          ticket_type: string
          updated_at: string
          work_type_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_name?: string | null
          closed_at?: string | null
          contact_phone?: string | null
          contract_id?: string | null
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
          resolution_due_at?: string | null
          resolution_notes?: string | null
          responded_at?: string | null
          response_due_at?: string | null
          scheduled_date?: string | null
          sla?: string | null
          sla_source?: string | null
          sla_working_days?: string | null
          sla_working_hours?: string | null
          source?: string | null
          status?: string
          support_mode?: string | null
          ticket_category?: string
          ticket_number: string
          ticket_type?: string
          updated_at?: string
          work_type_id?: string | null
        }
        Update: {
          asset_name?: string | null
          closed_at?: string | null
          contact_phone?: string | null
          contract_id?: string | null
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
          resolution_due_at?: string | null
          resolution_notes?: string | null
          responded_at?: string | null
          response_due_at?: string | null
          scheduled_date?: string | null
          sla?: string | null
          sla_source?: string | null
          sla_working_days?: string | null
          sla_working_hours?: string | null
          source?: string | null
          status?: string
          support_mode?: string | null
          ticket_category?: string
          ticket_number?: string
          ticket_type?: string
          updated_at?: string
          work_type_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tickets_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "contracts"
            referencedColumns: ["id"]
          },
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
          {
            foreignKeyName: "tickets_work_type_id_fkey"
            columns: ["work_type_id"]
            isOneToOne: false
            referencedRelation: "work_types"
            referencedColumns: ["id"]
          },
        ]
      }
      training_programs: {
        Row: {
          certificate_url: string | null
          cost: number | null
          created_at: string
          department: string | null
          duration_hours: number | null
          employee_id: string | null
          end_date: string | null
          feedback: string | null
          id: string
          notes: string | null
          program_name: string
          score: number | null
          start_date: string
          status: string
          trainer: string | null
          training_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          certificate_url?: string | null
          cost?: number | null
          created_at?: string
          department?: string | null
          duration_hours?: number | null
          employee_id?: string | null
          end_date?: string | null
          feedback?: string | null
          id?: string
          notes?: string | null
          program_name: string
          score?: number | null
          start_date: string
          status?: string
          trainer?: string | null
          training_type?: string
          updated_at?: string
        }
        Update: {
          certificate_url?: string | null
          cost?: number | null
          created_at?: string
          department?: string | null
          duration_hours?: number | null
          employee_id?: string | null
          end_date?: string | null
          feedback?: string | null
          id?: string
          notes?: string | null
          program_name?: string
          score?: number | null
          start_date?: string
          status?: string
          trainer?: string | null
          training_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_programs_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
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
      utility_readings: {
        Row: {
          asset_id: string | null
          created_at: string
          created_by: string
          id: string
          last_modified_at: string
          last_modified_by: string
          meter_master_id: string
          multiplier_override: number | null
          reading_date: string
          readings: NonNullable<Json>
          store: string
        }
        ComputedFields: never
        Insert: {
          asset_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          last_modified_at?: string
          last_modified_by?: string
          meter_master_id: string
          multiplier_override?: number | null
          reading_date: string
          readings?: NonNullable<Json>
          store: string
        }
        Update: {
          asset_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          last_modified_at?: string
          last_modified_by?: string
          meter_master_id?: string
          multiplier_override?: number | null
          reading_date?: string
          readings?: NonNullable<Json>
          store?: string
        }
        Relationships: [
          {
            foreignKeyName: "utility_readings_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "utility_readings_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "customer_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "utility_readings_meter_master_id_fkey"
            columns: ["meter_master_id"]
            isOneToOne: false
            referencedRelation: "meter_masters"
            referencedColumns: ["id"]
          },
        ]
      }
      vendor_contacts: {
        Row: {
          contact_person: string
          created_at: string
          designation: string | null
          email: string
          id: string
          is_primary: boolean
          phone: string
          updated_at: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          contact_person: string
          created_at?: string
          designation?: string | null
          email: string
          id?: string
          is_primary?: boolean
          phone: string
          updated_at?: string
          vendor_id: string
        }
        Update: {
          contact_person?: string
          created_at?: string
          designation?: string | null
          email?: string
          id?: string
          is_primary?: boolean
          phone?: string
          updated_at?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_contacts_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          category: string
          contact_person: string
          created_at: string
          email: string
          id: string
          name: string
          phone: string
          status: string
          updated_at: string
          vendor_type: string
        }
        ComputedFields: never
        Insert: {
          category: string
          contact_person: string
          created_at?: string
          email: string
          id?: string
          name: string
          phone: string
          status?: string
          updated_at?: string
          vendor_type?: string
        }
        Update: {
          category?: string
          contact_person?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string
          status?: string
          updated_at?: string
          vendor_type?: string
        }
        Relationships: []
      }
      vm_compliance_tasks: {
        Row: {
          assigned_to: string | null
          assigned_to_user_id: string | null
          compliance_status: string
          created_at: string
          description: string | null
          due_date: string
          frequency: string
          id: string
          is_recurring: boolean | null
          match_percentage: number | null
          parent_task_id: string | null
          planogram_id: string
          review_status: string | null
          scheduled_end_time: string | null
          scheduled_start_time: string | null
          status: string
          store_id: string
          submission_notes: string | null
          submitted_at: string | null
          submitted_latitude: number | null
          submitted_location_address: string | null
          submitted_longitude: number | null
          submitted_photo_url: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          assigned_to_user_id?: string | null
          compliance_status?: string
          created_at?: string
          description?: string | null
          due_date: string
          frequency?: string
          id?: string
          is_recurring?: boolean | null
          match_percentage?: number | null
          parent_task_id?: string | null
          planogram_id: string
          review_status?: string | null
          scheduled_end_time?: string | null
          scheduled_start_time?: string | null
          status?: string
          store_id: string
          submission_notes?: string | null
          submitted_at?: string | null
          submitted_latitude?: number | null
          submitted_location_address?: string | null
          submitted_longitude?: number | null
          submitted_photo_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          assigned_to_user_id?: string | null
          compliance_status?: string
          created_at?: string
          description?: string | null
          due_date?: string
          frequency?: string
          id?: string
          is_recurring?: boolean | null
          match_percentage?: number | null
          parent_task_id?: string | null
          planogram_id?: string
          review_status?: string | null
          scheduled_end_time?: string | null
          scheduled_start_time?: string | null
          status?: string
          store_id?: string
          submission_notes?: string | null
          submitted_at?: string | null
          submitted_latitude?: number | null
          submitted_location_address?: string | null
          submitted_longitude?: number | null
          submitted_photo_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vm_compliance_tasks_assigned_to_user_id_fkey"
            columns: ["assigned_to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vm_compliance_tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "vm_compliance_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vm_compliance_tasks_planogram_id_fkey"
            columns: ["planogram_id"]
            isOneToOne: false
            referencedRelation: "planograms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vm_compliance_tasks_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      vm_photo_submissions: {
        Row: {
          captured_at: string
          created_at: string
          id: string
          image_url: string
          latitude: number | null
          location_address: string | null
          longitude: number | null
          notes: string | null
          submitted_by: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          created_at?: string
          id?: string
          image_url: string
          latitude?: number | null
          location_address?: string | null
          longitude?: number | null
          notes?: string | null
          submitted_by: string
          task_id: string
        }
        Update: {
          captured_at?: string
          created_at?: string
          id?: string
          image_url?: string
          latitude?: number | null
          location_address?: string | null
          longitude?: number | null
          notes?: string | null
          submitted_by?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vm_photo_submissions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "vm_compliance_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      vm_reviews: {
        Row: {
          annotations: Json | null
          feedback: string | null
          id: string
          rating: number
          reviewed_at: string
          reviewed_by: string
          status: string
          submission_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          annotations?: Json | null
          feedback?: string | null
          id?: string
          rating: number
          reviewed_at?: string
          reviewed_by: string
          status: string
          submission_id: string
          task_id: string
        }
        Update: {
          annotations?: Json | null
          feedback?: string | null
          id?: string
          rating?: number
          reviewed_at?: string
          reviewed_by?: string
          status?: string
          submission_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vm_reviews_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "vm_photo_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vm_reviews_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "vm_compliance_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      work_type_parts: {
        Row: {
          id: string
          quantity: number
          spare_part_id: string
          work_type_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          quantity?: number
          spare_part_id: string
          work_type_id: string
        }
        Update: {
          id?: string
          quantity?: number
          spare_part_id?: string
          work_type_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_type_parts_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_type_parts_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_type_parts_work_type_id_fkey"
            columns: ["work_type_id"]
            isOneToOne: false
            referencedRelation: "work_types"
            referencedColumns: ["id"]
          },
        ]
      }
      work_types: {
        Row: {
          asset_category: string | null
          checklist_template_id: string | null
          created_at: string
          crew_size: number
          description: string | null
          duration_mins: number
          id: string
          is_active: boolean
          name: string
          required_skills: string[]
          ticket_category: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          asset_category?: string | null
          checklist_template_id?: string | null
          created_at?: string
          crew_size?: number
          description?: string | null
          duration_mins?: number
          id?: string
          is_active?: boolean
          name: string
          required_skills?: string[]
          ticket_category?: string
          updated_at?: string
        }
        Update: {
          asset_category?: string | null
          checklist_template_id?: string | null
          created_at?: string
          crew_size?: number
          description?: string | null
          duration_mins?: number
          id?: string
          is_active?: boolean
          name?: string
          required_skills?: string[]
          ticket_category?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_types_checklist_template_id_fkey"
            columns: ["checklist_template_id"]
            isOneToOne: false
            referencedRelation: "checklist_templates"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      assets: {
        Row: {
          asset_number: string | null
          category: string | null
          customer_id: string | null
          customer_name: string | null
          id: string | null
          name: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          asset_number?: string | null
          category?: string | null
          customer_id?: string | null
          customer_name?: string | null
          id?: string | null
          name?: string | null
          status?: string | null
        }
        Update: {
          asset_number?: string | null
          category?: string | null
          customer_id?: string | null
          customer_name?: string | null
          id?: string | null
          name?: string | null
          status?: string | null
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
      inventory_items: {
        Row: {
          asset_master_id: string | null
          barcode: string | null
          category: string | null
          created_at: string | null
          expiry_tracking: boolean | null
          id: string | null
          location: string | null
          max_stock: number | null
          min_stock: number | null
          name: string | null
          rate_validity_date: string | null
          rate_validity_days: number | null
          selling_price: number | null
          sku: string | null
          status: string | null
          stock_qty: number | null
          supplier: string | null
          unit: string | null
          unit_cost: number | null
          updated_at: string | null
          vendor_id: string | null
        }
        ComputedFields: never
        Insert: {
          asset_master_id?: string | null
          barcode?: string | null
          category?: string | null
          created_at?: string | null
          expiry_tracking?: boolean | null
          id?: string | null
          location?: string | null
          max_stock?: number | null
          min_stock?: number | null
          name?: string | null
          rate_validity_date?: string | null
          rate_validity_days?: number | null
          selling_price?: number | null
          sku?: string | null
          status?: string | null
          stock_qty?: number | null
          supplier?: string | null
          unit?: string | null
          unit_cost?: number | null
          updated_at?: string | null
          vendor_id?: string | null
        }
        Update: {
          asset_master_id?: string | null
          barcode?: string | null
          category?: string | null
          created_at?: string | null
          expiry_tracking?: boolean | null
          id?: string | null
          location?: string | null
          max_stock?: number | null
          min_stock?: number | null
          name?: string | null
          rate_validity_date?: string | null
          rate_validity_days?: number | null
          selling_price?: number | null
          sku?: string | null
          status?: string | null
          stock_qty?: number | null
          supplier?: string | null
          unit?: string | null
          unit_cost?: number | null
          updated_at?: string | null
          vendor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "spare_parts_product_id_fkey"
            columns: ["asset_master_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spare_parts_vendor_id_fkey"
            columns: ["vendor_id"]
            isOneToOne: false
            referencedRelation: "vendors"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_working_minutes: {
        Args: { _days: string; _from: string; _hours: string; _mins: number }
        Returns: string
      }
      can_manage_hr: { Args: { _user_id: string }; Returns: boolean }
      create_ticket_invoice: {
        Args: {
          _due_date: string
          _lines: Json
          _tax_percent: number
          _ticket_id: string
        }
        Returns: string
      }
      dispatch_job: {
        Args: {
          _appointment_id: string
          _date: string
          _duration: string
          _engineer_ids: string[]
          _ticket_id: string
          _time: string
        }
        Returns: string
      }
      finish_remote_fix: {
        Args: {
          _call_id: string
          _notes: string
          _outcome: string
          _parts?: Json
        }
        Returns: undefined
      }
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
      is_app_admin: { Args: { _user_id: string }; Returns: boolean }
      my_employee_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      record_ticket_part_usage: {
        Args: {
          _bag_inventory_id: string
          _quantity: number
          _ticket_id: string
        }
        Returns: undefined
      }
      remote_fix_pending: { Args: { _ticket_id: string }; Returns: boolean }
      service_dashboard: { Args: { _days: number }; Returns: Json }
      sla_window: {
        Args: { _days: string; _hours: string }
        Returns: Record<string, unknown>
      }
      sync_grn_line_stock: { Args: { _line_id: string }; Returns: undefined }
      ticket_entitlement: {
        Args: {
          _asset_name: string
          _at: string
          _customer_id: string
          _priority: string
        }
        Returns: {
          contract_id: string
          contract_number: string
          resolution_mins: number
          response_mins: number
          source: string
        }[]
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
