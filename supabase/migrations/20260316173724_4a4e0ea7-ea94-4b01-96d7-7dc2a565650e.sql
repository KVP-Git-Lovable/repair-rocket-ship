
-- Expand contracts table with detailed service fields
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS coverage_type text DEFAULT 'Comprehensive';
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS sla_response_hours numeric DEFAULT 4;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS sla_resolution_hours numeric DEFAULT 24;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS pm_frequency text DEFAULT 'Quarterly';
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS pm_visits_per_year integer DEFAULT 4;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS spares_included boolean DEFAULT false;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS spares_coverage_details text;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS inclusions text;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS exclusions text;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS penalty_clause text;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS billing_frequency text DEFAULT 'Quarterly';
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS auto_renew boolean DEFAULT false;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS contact_person text;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS contact_phone text;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS max_breakdowns_per_year integer;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS working_hours text DEFAULT '9 AM - 6 PM';
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS working_days text DEFAULT 'Mon-Sat';

-- Create contract_covered_assets to link multiple assets per contract
CREATE TABLE public.contract_covered_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid REFERENCES public.contracts(id) ON DELETE CASCADE NOT NULL,
  asset_name text NOT NULL,
  asset_category text DEFAULT 'General',
  model text,
  serial_number text,
  site_address text,
  coverage_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.contract_covered_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view contract_covered_assets" ON public.contract_covered_assets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert contract_covered_assets" ON public.contract_covered_assets FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update contract_covered_assets" ON public.contract_covered_assets FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete contract_covered_assets" ON public.contract_covered_assets FOR DELETE TO authenticated USING (true);
