CREATE TABLE public.ticket_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  content text NOT NULL,
  created_by text DEFAULT 'System',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.ticket_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage ticket notes"
  ON public.ticket_notes
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);