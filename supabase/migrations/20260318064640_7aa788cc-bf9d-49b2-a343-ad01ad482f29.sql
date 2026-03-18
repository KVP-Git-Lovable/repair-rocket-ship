
-- PM Schedules table
CREATE TABLE public.pm_schedules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
  asset_id UUID REFERENCES public.customer_assets(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  asset_name TEXT NOT NULL,
  site_address TEXT,
  scheduled_date DATE NOT NULL,
  scheduled_time TEXT NOT NULL DEFAULT '09:00',
  dispatcher_id UUID REFERENCES public.dispatchers(id) ON DELETE SET NULL,
  dispatcher_name TEXT,
  status TEXT NOT NULL DEFAULT 'Scheduled',
  pm_type TEXT NOT NULL DEFAULT 'Quarterly',
  notes TEXT,
  completed_date DATE,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE SET NULL,
  recurrence_rule TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.pm_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view pm_schedules" ON public.pm_schedules FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert pm_schedules" ON public.pm_schedules FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update pm_schedules" ON public.pm_schedules FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete pm_schedules" ON public.pm_schedules FOR DELETE TO authenticated USING (true);

-- Checklist Templates
CREATE TABLE public.checklist_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  asset_category TEXT NOT NULL DEFAULT 'General',
  service_type TEXT NOT NULL DEFAULT 'Preventive Maintenance',
  description TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.checklist_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view checklist_templates" ON public.checklist_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert checklist_templates" ON public.checklist_templates FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update checklist_templates" ON public.checklist_templates FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete checklist_templates" ON public.checklist_templates FOR DELETE TO authenticated USING (true);

-- Checklist Template Items
CREATE TABLE public.checklist_template_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID NOT NULL REFERENCES public.checklist_templates(id) ON DELETE CASCADE,
  item_order INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  description TEXT,
  is_required BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.checklist_template_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view checklist_template_items" ON public.checklist_template_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert checklist_template_items" ON public.checklist_template_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update checklist_template_items" ON public.checklist_template_items FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete checklist_template_items" ON public.checklist_template_items FOR DELETE TO authenticated USING (true);

-- Ticket Checklists (executed on a ticket)
CREATE TABLE public.ticket_checklists (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  template_id UUID REFERENCES public.checklist_templates(id) ON DELETE SET NULL,
  template_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'In Progress',
  completed_by UUID,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view ticket_checklists" ON public.ticket_checklists FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert ticket_checklists" ON public.ticket_checklists FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update ticket_checklists" ON public.ticket_checklists FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete ticket_checklists" ON public.ticket_checklists FOR DELETE TO authenticated USING (true);

-- Ticket Checklist Items (individual results)
CREATE TABLE public.ticket_checklist_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  checklist_id UUID NOT NULL REFERENCES public.ticket_checklists(id) ON DELETE CASCADE,
  item_order INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  description TEXT,
  is_required BOOLEAN NOT NULL DEFAULT true,
  result TEXT DEFAULT 'pending',
  notes TEXT,
  photo_urls TEXT[] DEFAULT '{}',
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_checklist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view ticket_checklist_items" ON public.ticket_checklist_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert ticket_checklist_items" ON public.ticket_checklist_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update ticket_checklist_items" ON public.ticket_checklist_items FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete ticket_checklist_items" ON public.ticket_checklist_items FOR DELETE TO authenticated USING (true);

-- Add lifecycle columns to customer_assets
ALTER TABLE public.customer_assets ADD COLUMN IF NOT EXISTS commissioning_date DATE;
ALTER TABLE public.customer_assets ADD COLUMN IF NOT EXISTS decommission_date DATE;
ALTER TABLE public.customer_assets ADD COLUMN IF NOT EXISTS lifecycle_status TEXT NOT NULL DEFAULT 'Active';
ALTER TABLE public.customer_assets ADD COLUMN IF NOT EXISTS last_service_date DATE;
ALTER TABLE public.customer_assets ADD COLUMN IF NOT EXISTS next_pm_date DATE;
ALTER TABLE public.customer_assets ADD COLUMN IF NOT EXISTS notes TEXT;

-- Storage bucket for checklist photos
INSERT INTO storage.buckets (id, name, public) VALUES ('checklist-photos', 'checklist-photos', true);

-- RLS for checklist photos bucket
CREATE POLICY "Authenticated can upload checklist photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'checklist-photos');
CREATE POLICY "Anyone can view checklist photos" ON storage.objects FOR SELECT USING (bucket_id = 'checklist-photos');
CREATE POLICY "Authenticated can delete checklist photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'checklist-photos');
