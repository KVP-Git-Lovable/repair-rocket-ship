
-- Spare Parts master table (central inventory, not per-dispatcher like bag_inventory)
CREATE TABLE public.spare_parts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT,
  category TEXT NOT NULL DEFAULT 'General',
  stock_qty INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 1,
  max_stock INTEGER NOT NULL DEFAULT 100,
  unit_price NUMERIC NOT NULL DEFAULT 0,
  location TEXT,
  supplier TEXT,
  last_restocked DATE,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.spare_parts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view spare_parts" ON public.spare_parts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert spare_parts" ON public.spare_parts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update spare_parts" ON public.spare_parts FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete spare_parts" ON public.spare_parts FOR DELETE TO authenticated USING (true);

-- Feedback & Rating table
CREATE TABLE public.ticket_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE NOT NULL,
  ticket_number TEXT,
  customer_name TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 0,
  feedback_text TEXT,
  category TEXT NOT NULL DEFAULT 'General',
  submitted_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ticket_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view ticket_feedback" ON public.ticket_feedback FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert ticket_feedback" ON public.ticket_feedback FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update ticket_feedback" ON public.ticket_feedback FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete ticket_feedback" ON public.ticket_feedback FOR DELETE TO authenticated USING (true);

-- Case Closure table
CREATE TABLE public.case_closures (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE NOT NULL,
  ticket_number TEXT,
  customer_name TEXT NOT NULL,
  closure_type TEXT NOT NULL DEFAULT 'Resolved',
  root_cause TEXT,
  resolution_summary TEXT,
  parts_used TEXT,
  labor_hours NUMERIC DEFAULT 0,
  follow_up_required BOOLEAN DEFAULT false,
  follow_up_date DATE,
  follow_up_notes TEXT,
  closed_by UUID,
  closed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.case_closures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view case_closures" ON public.case_closures FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert case_closures" ON public.case_closures FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update case_closures" ON public.case_closures FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete case_closures" ON public.case_closures FOR DELETE TO authenticated USING (true);

-- Defects & R&D table
CREATE TABLE public.defect_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE SET NULL,
  ticket_number TEXT,
  title TEXT NOT NULL,
  description TEXT,
  asset_name TEXT,
  defect_type TEXT NOT NULL DEFAULT 'Design',
  severity TEXT NOT NULL DEFAULT 'Medium',
  status TEXT NOT NULL DEFAULT 'Reported',
  root_cause_analysis TEXT,
  corrective_action TEXT,
  reported_by UUID,
  assigned_to TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.defect_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view defect_reports" ON public.defect_reports FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert defect_reports" ON public.defect_reports FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update defect_reports" ON public.defect_reports FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete defect_reports" ON public.defect_reports FOR DELETE TO authenticated USING (true);

-- Escalations table
CREATE TABLE public.escalations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE NOT NULL,
  ticket_number TEXT,
  customer_name TEXT NOT NULL,
  escalation_level TEXT NOT NULL DEFAULT 'L1',
  reason TEXT NOT NULL,
  description TEXT,
  escalated_to TEXT,
  escalated_by UUID,
  status TEXT NOT NULL DEFAULT 'Open',
  resolution_notes TEXT,
  video_call_url TEXT,
  video_call_scheduled_at TIMESTAMPTZ,
  video_call_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.escalations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view escalations" ON public.escalations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert escalations" ON public.escalations FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update escalations" ON public.escalations FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete escalations" ON public.escalations FOR DELETE TO authenticated USING (true);
