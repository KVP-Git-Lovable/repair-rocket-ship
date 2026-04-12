-- Add service_value and template_id to contracts
ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS service_value numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS template_id uuid REFERENCES public.contract_templates(id);

-- Create payment_milestones table
CREATE TABLE public.payment_milestones (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  milestone_number integer NOT NULL DEFAULT 1,
  due_date date NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pending',
  invoice_number text,
  paid_date date,
  paid_amount numeric DEFAULT 0,
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view payment_milestones" ON public.payment_milestones FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert payment_milestones" ON public.payment_milestones FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update payment_milestones" ON public.payment_milestones FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete payment_milestones" ON public.payment_milestones FOR DELETE TO authenticated USING (true);