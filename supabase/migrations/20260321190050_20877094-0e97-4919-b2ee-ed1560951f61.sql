
CREATE TABLE public.ticket_milestones (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_date DATE,
  completed_date DATE,
  status TEXT NOT NULL DEFAULT 'Pending',
  milestone_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view ticket_milestones" ON public.ticket_milestones FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert ticket_milestones" ON public.ticket_milestones FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update ticket_milestones" ON public.ticket_milestones FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete ticket_milestones" ON public.ticket_milestones FOR DELETE TO authenticated USING (true);
