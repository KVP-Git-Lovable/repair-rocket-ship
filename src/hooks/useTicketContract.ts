import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** The contract that covers a ticket, with the terms that decide deadlines and charges. */
export function useTicketContract(contractId?: string | null) {
  return useQuery({
    queryKey: ["ticket-contract", contractId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contracts")
        .select("id, start_date, contract_number, contract_type, coverage_type, labour_included, labour_hours_included, labour_rate_per_hour, travel_included, travel_radius_km, travel_rate_per_km, spares_included, spares_coverage_percent, spares_max_value, pricing_model, visit_charge, payment_terms_days")
        .eq("id", contractId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!contractId,
  });
}
