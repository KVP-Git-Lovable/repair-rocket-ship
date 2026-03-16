
-- Add new columns to tickets table
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS source text DEFAULT 'Phone';
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS contact_phone text;
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS resolution_notes text;
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS scheduled_date date;

-- Create customer_assets table
CREATE TABLE public.customer_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES public.customers(id) ON DELETE CASCADE NOT NULL,
  customer_name text NOT NULL,
  asset_name text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  model text,
  serial_number text,
  site_address text,
  install_date date,
  warranty_expiry date,
  amc_expiry date,
  status text NOT NULL DEFAULT 'Operational',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.customer_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view customer_assets" ON public.customer_assets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert customer_assets" ON public.customer_assets FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update customer_assets" ON public.customer_assets FOR UPDATE TO authenticated USING (true);

-- Create ticket_attachments table
CREATE TABLE public.ticket_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid REFERENCES public.tickets(id) ON DELETE CASCADE NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_size bigint,
  file_type text,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view ticket_attachments" ON public.ticket_attachments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert ticket_attachments" ON public.ticket_attachments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can delete ticket_attachments" ON public.ticket_attachments FOR DELETE TO authenticated USING (true);

-- Create storage bucket for ticket attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('ticket-attachments', 'ticket-attachments', true);

-- Storage policies
CREATE POLICY "Authenticated can upload ticket attachments" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'ticket-attachments');
CREATE POLICY "Anyone can view ticket attachments" ON storage.objects FOR SELECT USING (bucket_id = 'ticket-attachments');
CREATE POLICY "Authenticated can delete ticket attachments" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'ticket-attachments');

-- Add delete policy on tickets table
CREATE POLICY "Authenticated users can delete tickets" ON public.tickets FOR DELETE TO authenticated USING (true);
