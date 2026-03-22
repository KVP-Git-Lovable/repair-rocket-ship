
-- Add address to contracts
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS address text;

-- Add SLA/PM override and address inheritance fields to contract_covered_assets
ALTER TABLE public.contract_covered_assets 
  ADD COLUMN IF NOT EXISTS same_sla_pm boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS same_address boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS custom_sla_response_hours numeric,
  ADD COLUMN IF NOT EXISTS custom_sla_resolution_hours numeric,
  ADD COLUMN IF NOT EXISTS custom_pm_frequency text,
  ADD COLUMN IF NOT EXISTS custom_pm_visits_per_year integer,
  ADD COLUMN IF NOT EXISTS customer_asset_id uuid REFERENCES public.customer_assets(id);
