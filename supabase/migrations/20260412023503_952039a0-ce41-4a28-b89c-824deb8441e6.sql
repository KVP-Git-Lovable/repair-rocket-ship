
-- Contract Templates table
CREATE TABLE public.contract_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  contract_type TEXT NOT NULL DEFAULT 'AMC',
  coverage_type TEXT DEFAULT 'Comprehensive',
  sla_response_hours NUMERIC DEFAULT 4,
  sla_resolution_hours NUMERIC DEFAULT 24,
  pm_frequency TEXT DEFAULT 'Quarterly',
  pm_visits_per_year INTEGER DEFAULT 4,
  spares_included BOOLEAN DEFAULT false,
  spares_max_value NUMERIC DEFAULT 0,
  spares_coverage_details TEXT,
  consumables_included BOOLEAN DEFAULT false,
  consumables_list TEXT,
  inclusions TEXT,
  exclusions TEXT,
  penalty_clause TEXT,
  billing_frequency TEXT DEFAULT 'Quarterly',
  working_hours TEXT DEFAULT '9 AM - 6 PM',
  working_days TEXT DEFAULT 'Mon-Sat',
  max_breakdowns_per_year INTEGER,
  auto_renew BOOLEAN DEFAULT false,
  annual_value NUMERIC DEFAULT 0,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.contract_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view contract_templates" ON public.contract_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert contract_templates" ON public.contract_templates FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update contract_templates" ON public.contract_templates FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete contract_templates" ON public.contract_templates FOR DELETE TO authenticated USING (true);

-- Add contract_id to customer_assets
ALTER TABLE public.customer_assets ADD COLUMN IF NOT EXISTS contract_id UUID REFERENCES public.contracts(id);
