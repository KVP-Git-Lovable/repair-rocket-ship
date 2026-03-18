
CREATE TABLE public.dispatcher_engineers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatcher_id UUID NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  engineer_id UUID NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  notes TEXT,
  UNIQUE(dispatcher_id, engineer_id)
);

ALTER TABLE public.dispatcher_engineers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view dispatcher_engineers" ON public.dispatcher_engineers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert dispatcher_engineers" ON public.dispatcher_engineers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update dispatcher_engineers" ON public.dispatcher_engineers FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete dispatcher_engineers" ON public.dispatcher_engineers FOR DELETE TO authenticated USING (true);
