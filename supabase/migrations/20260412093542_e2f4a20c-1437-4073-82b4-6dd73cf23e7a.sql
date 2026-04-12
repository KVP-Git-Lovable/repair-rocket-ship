
CREATE TABLE public.contract_template_spare_parts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID NOT NULL REFERENCES public.contract_templates(id) ON DELETE CASCADE,
  spare_part_id UUID NOT NULL REFERENCES public.spare_parts(id) ON DELETE CASCADE,
  coverage_status TEXT NOT NULL DEFAULT 'Covered',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(template_id, spare_part_id)
);

ALTER TABLE public.contract_template_spare_parts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view contract_template_spare_parts" ON public.contract_template_spare_parts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert contract_template_spare_parts" ON public.contract_template_spare_parts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update contract_template_spare_parts" ON public.contract_template_spare_parts FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete contract_template_spare_parts" ON public.contract_template_spare_parts FOR DELETE TO authenticated USING (true);
