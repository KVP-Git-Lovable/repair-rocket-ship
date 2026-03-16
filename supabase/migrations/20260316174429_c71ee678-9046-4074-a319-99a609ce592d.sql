
CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  customer_name text NOT NULL,
  dispatcher_name text,
  appointment_date date NOT NULL,
  appointment_time text NOT NULL DEFAULT '09:00',
  duration text DEFAULT '1h',
  location text,
  type text NOT NULL DEFAULT 'Maintenance',
  status text NOT NULL DEFAULT 'Scheduled',
  ticket_id uuid REFERENCES public.tickets(id) ON DELETE SET NULL,
  ticket_number text,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view appointments" ON public.appointments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert appointments" ON public.appointments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update appointments" ON public.appointments FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete appointments" ON public.appointments FOR DELETE TO authenticated USING (true);
