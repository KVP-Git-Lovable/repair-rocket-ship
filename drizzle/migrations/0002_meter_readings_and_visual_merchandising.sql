
INSERT INTO public.stores (name, location_type, customer_id, address, city)
SELECT c.name, 'customer_site', c.id, c.address, c.city FROM public.customers c;

CREATE FUNCTION public.add_customer_site() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  INSERT INTO public.stores (name, location_type, customer_id, address, city)
  VALUES (NEW.name, 'customer_site', NEW.id, NEW.address, NEW.city);
  RETURN NEW;
END $$;
CREATE TRIGGER add_customer_site AFTER INSERT ON public.customers FOR EACH ROW EXECUTE FUNCTION public.add_customer_site();

CREATE VIEW public.assets WITH (security_invoker = true) AS
  SELECT id, asset_name AS name, serial_number AS asset_number, category, customer_id, customer_name, status
  FROM public.customer_assets;
GRANT SELECT ON public.assets TO authenticated;
GRANT ALL ON public.assets TO service_role;

CREATE TABLE public.meter_masters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  details_to_capture text NOT NULL DEFAULT 'Both',
  reading_parameters text[] NOT NULL DEFAULT '{KWH}',
  reading_parameter_multipliers numeric[] NOT NULL DEFAULT '{1}',
  reading_parameter_count integer NOT NULL DEFAULT 1,
  store_wise_mf boolean NOT NULL DEFAULT false,
  created_by text NOT NULL DEFAULT 'System',
  last_modified_by text NOT NULL DEFAULT 'System',
  created_at timestamptz NOT NULL DEFAULT now(),
  last_modified_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.meter_master_store_mf (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meter_master_id uuid NOT NULL REFERENCES public.meter_masters(id) ON DELETE CASCADE,
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  reading_parameter_index integer NOT NULL DEFAULT 0,
  multiplication_factor numeric NOT NULL DEFAULT 1,
  start_date date NOT NULL,
  end_date date,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
CREATE TABLE public.asset_meter_multipliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid NOT NULL REFERENCES public.customer_assets(id) ON DELETE CASCADE,
  meter_master_id uuid NOT NULL REFERENCES public.meter_masters(id) ON DELETE CASCADE,
  multiplier numeric NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  UNIQUE (asset_id, meter_master_id)
);
CREATE TABLE public.utility_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store text NOT NULL,
  meter_master_id uuid NOT NULL REFERENCES public.meter_masters(id),
  asset_id uuid REFERENCES public.customer_assets(id) ON DELETE SET NULL,
  reading_date date NOT NULL,
  readings jsonb NOT NULL DEFAULT '{}',
  multiplier_override numeric,
  created_by text NOT NULL DEFAULT 'System',
  last_modified_by text NOT NULL DEFAULT 'System',
  created_at timestamptz NOT NULL DEFAULT now(),
  last_modified_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (store, meter_master_id, asset_id, reading_date)
);

CREATE TABLE public.planograms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  image_url text NOT NULL,
  zone text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  frequency text DEFAULT 'one-time',
  schedule_date date,
  schedule_time text,
  schedule_days_of_week integer[],
  schedule_day_of_week integer,
  schedule_day_of_month integer,
  schedule_week_of_month integer,
  deadline date,
  assigned_to_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.planogram_stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  planogram_id uuid NOT NULL REFERENCES public.planograms(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE (planogram_id, store_id)
);
CREATE TABLE public.vm_compliance_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  planogram_id uuid NOT NULL REFERENCES public.planograms(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id),
  title text NOT NULL,
  description text,
  due_date timestamptz NOT NULL,
  frequency text NOT NULL DEFAULT 'one-time',
  is_recurring boolean DEFAULT false,
  parent_task_id uuid REFERENCES public.vm_compliance_tasks(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending',
  compliance_status text NOT NULL DEFAULT 'pending',
  review_status text,
  match_percentage numeric,
  assigned_to text,
  assigned_to_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  scheduled_start_time text,
  scheduled_end_time text,
  submission_notes text,
  submitted_at timestamptz,
  submitted_photo_url text,
  submitted_latitude numeric,
  submitted_longitude numeric,
  submitted_location_address text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.vm_photo_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.vm_compliance_tasks(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  captured_at timestamptz NOT NULL DEFAULT now(),
  submitted_by text NOT NULL,
  notes text,
  latitude numeric,
  longitude numeric,
  location_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.vm_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid NOT NULL REFERENCES public.vm_compliance_tasks(id) ON DELETE CASCADE,
  submission_id uuid NOT NULL REFERENCES public.vm_photo_submissions(id) ON DELETE CASCADE,
  reviewed_by text NOT NULL,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL,
  rating integer NOT NULL,
  feedback text,
  annotations jsonb
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['meter_masters','meter_master_store_mf','asset_meter_multipliers','utility_readings',
    'planograms','planogram_stores','vm_compliance_tasks','vm_photo_submissions','vm_reviews'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Signed-in users manage %s" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t, t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['meter_master_store_mf','planograms','vm_compliance_tasks'] LOOP
    EXECUTE format('CREATE TRIGGER touch_%s BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()', t, t);
  END LOOP;
END $$;

CREATE FUNCTION public.touch_last_modified_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.last_modified_at = now(); RETURN NEW; END $$;
CREATE TRIGGER touch_meter_masters BEFORE UPDATE ON public.meter_masters FOR EACH ROW EXECUTE FUNCTION public.touch_last_modified_at();
CREATE TRIGGER touch_utility_readings BEFORE UPDATE ON public.utility_readings FOR EACH ROW EXECUTE FUNCTION public.touch_last_modified_at();

CREATE INDEX ON public.meter_master_store_mf (meter_master_id);
CREATE INDEX ON public.meter_master_store_mf (store_id);
CREATE INDEX ON public.asset_meter_multipliers (meter_master_id);
CREATE INDEX ON public.utility_readings (meter_master_id);
CREATE INDEX ON public.utility_readings (asset_id);
CREATE INDEX ON public.utility_readings (reading_date DESC);
CREATE INDEX ON public.planograms (assigned_to_user_id);
CREATE INDEX ON public.planogram_stores (store_id);
CREATE INDEX ON public.vm_compliance_tasks (planogram_id);
CREATE INDEX ON public.vm_compliance_tasks (store_id);
CREATE INDEX ON public.vm_compliance_tasks (parent_task_id);
CREATE INDEX ON public.vm_compliance_tasks (assigned_to_user_id);
CREATE INDEX ON public.vm_photo_submissions (task_id);
CREATE INDEX ON public.vm_reviews (task_id);
CREATE INDEX ON public.vm_reviews (submission_id);
