
-- Bag Inventory: what parts each engineer carries
CREATE TABLE public.bag_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatcher_id UUID NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  part_name TEXT NOT NULL,
  sku TEXT,
  quantity INTEGER NOT NULL DEFAULT 0,
  min_quantity INTEGER NOT NULL DEFAULT 1,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.bag_inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view bag inventory" ON public.bag_inventory FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert bag inventory" ON public.bag_inventory FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update bag inventory" ON public.bag_inventory FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete bag inventory" ON public.bag_inventory FOR DELETE TO authenticated USING (true);

-- Bag Requisitions: request/approve parts for bag
CREATE TYPE public.requisition_status AS ENUM ('pending', 'approved', 'rejected', 'fulfilled');

CREATE TABLE public.bag_requisitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatcher_id UUID NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  part_name TEXT NOT NULL,
  sku TEXT,
  quantity_requested INTEGER NOT NULL DEFAULT 1,
  quantity_approved INTEGER,
  status requisition_status NOT NULL DEFAULT 'pending',
  requested_by UUID REFERENCES auth.users(id),
  approved_by UUID REFERENCES auth.users(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.bag_requisitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view requisitions" ON public.bag_requisitions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert requisitions" ON public.bag_requisitions FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update requisitions" ON public.bag_requisitions FOR UPDATE TO authenticated USING (true);

-- Bag Usage Log: track when parts are used from bag
CREATE TABLE public.bag_usage_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bag_inventory_id UUID REFERENCES public.bag_inventory(id) ON DELETE SET NULL,
  dispatcher_id UUID NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  part_name TEXT NOT NULL,
  quantity_used INTEGER NOT NULL DEFAULT 1,
  ticket_id UUID REFERENCES public.tickets(id),
  ticket_number TEXT,
  customer_name TEXT,
  used_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.bag_usage_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view usage log" ON public.bag_usage_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert usage log" ON public.bag_usage_log FOR INSERT TO authenticated WITH CHECK (true);

-- Engineer Tools: tools provisioned to each engineer
CREATE TABLE public.engineer_tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatcher_id UUID NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  tool_name TEXT NOT NULL,
  tool_category TEXT NOT NULL DEFAULT 'General',
  serial_number TEXT,
  condition TEXT NOT NULL DEFAULT 'Good',
  provisioned_date DATE NOT NULL DEFAULT CURRENT_DATE,
  return_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.engineer_tools ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view tools" ON public.engineer_tools FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert tools" ON public.engineer_tools FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update tools" ON public.engineer_tools FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete tools" ON public.engineer_tools FOR DELETE TO authenticated USING (true);

-- Engineer Skills: dynamic skill mapping
CREATE TABLE public.engineer_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatcher_id UUID NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  proficiency_level INTEGER NOT NULL DEFAULT 1 CHECK (proficiency_level >= 1 AND proficiency_level <= 5),
  tickets_resolved INTEGER NOT NULL DEFAULT 0,
  avg_resolution_hours NUMERIC(6,2) DEFAULT 0,
  last_used TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (dispatcher_id, skill_name)
);

ALTER TABLE public.engineer_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view skills" ON public.engineer_skills FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert skills" ON public.engineer_skills FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update skills" ON public.engineer_skills FOR UPDATE TO authenticated USING (true);
