CREATE TABLE public.customer_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  name text NOT NULL,
  designation text,
  email text,
  phone text,
  is_primary boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX customer_contacts_customer_id_idx ON public.customer_contacts (customer_id);
CREATE UNIQUE INDEX customer_contacts_one_primary_idx ON public.customer_contacts (customer_id) WHERE is_primary;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_contacts TO authenticated;
GRANT ALL ON public.customer_contacts TO service_role;
ALTER TABLE public.customer_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view customer_contacts" ON public.customer_contacts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert customer_contacts" ON public.customer_contacts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update customer_contacts" ON public.customer_contacts FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

INSERT INTO public.customer_contacts (customer_id, name, email, phone, is_primary)
SELECT id, btrim(contact_person), email, phone, true
FROM public.customers
WHERE btrim(coalesce(contact_person, '')) <> '';

-- Only one primary contact per customer; a customer's first contact is primary.
CREATE FUNCTION public.set_primary_customer_contact() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NOT EXISTS (SELECT 1 FROM public.customer_contacts WHERE customer_id = NEW.customer_id) THEN
    NEW.is_primary := true;
  END IF;
  IF NEW.is_primary THEN
    UPDATE public.customer_contacts SET is_primary = false
    WHERE customer_id = NEW.customer_id AND id <> NEW.id AND is_primary;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER set_primary_customer_contact BEFORE INSERT OR UPDATE ON public.customer_contacts
FOR EACH ROW EXECUTE FUNCTION public.set_primary_customer_contact();

CREATE FUNCTION public.sync_primary_contact_to_customer() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.is_primary THEN
    UPDATE public.customers SET contact_person = NEW.name, email = NEW.email, phone = NEW.phone
    WHERE id = NEW.customer_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER sync_primary_contact_to_customer AFTER INSERT OR UPDATE ON public.customer_contacts
FOR EACH ROW EXECUTE FUNCTION public.sync_primary_contact_to_customer();

CREATE FUNCTION public.add_first_customer_contact() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF btrim(coalesce(NEW.contact_person, '')) <> '' THEN
    INSERT INTO public.customer_contacts (customer_id, name, email, phone, is_primary)
    VALUES (NEW.id, btrim(NEW.contact_person), NEW.email, NEW.phone, true);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER add_first_customer_contact AFTER INSERT ON public.customers
FOR EACH ROW EXECUTE FUNCTION public.add_first_customer_contact();

UPDATE public.contracts r SET customer_id = c.id FROM public.customers c WHERE r.customer_id IS NULL AND r.customer_name = c.name;
UPDATE public.tickets r SET customer_id = c.id FROM public.customers c WHERE r.customer_id IS NULL AND r.customer_name = c.name;
UPDATE public.pm_schedules r SET customer_id = c.id FROM public.customers c WHERE r.customer_id IS NULL AND r.customer_name = c.name;

-- Keep customer_id in step with the customer name chosen on a record.
CREATE FUNCTION public.link_record_to_customer() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.customer_name IS NOT DISTINCT FROM OLD.customer_name THEN RETURN NEW; END IF;
  ELSIF NEW.customer_id IS NOT NULL THEN
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM public.customers WHERE id = NEW.customer_id AND name = NEW.customer_name) THEN
    RETURN NEW;
  END IF;
  SELECT id INTO NEW.customer_id FROM public.customers WHERE name = NEW.customer_name ORDER BY created_at LIMIT 1;
  RETURN NEW;
END $$;
CREATE TRIGGER link_record_to_customer BEFORE INSERT OR UPDATE OF customer_name ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.link_record_to_customer();
CREATE TRIGGER link_record_to_customer BEFORE INSERT OR UPDATE OF customer_name ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.link_record_to_customer();
CREATE TRIGGER link_record_to_customer BEFORE INSERT OR UPDATE OF customer_name ON public.pm_schedules FOR EACH ROW EXECUTE FUNCTION public.link_record_to_customer();

-- A customer rename follows through to the name stored on their records.
CREATE FUNCTION public.propagate_customer_rename() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.name IS NOT DISTINCT FROM OLD.name THEN RETURN NEW; END IF;
  UPDATE public.contracts SET customer_name = NEW.name WHERE customer_id = NEW.id;
  UPDATE public.customer_assets SET customer_name = NEW.name WHERE customer_id = NEW.id;
  UPDATE public.tickets SET customer_name = NEW.name WHERE customer_id = NEW.id;
  UPDATE public.pm_schedules SET customer_name = NEW.name WHERE customer_id = NEW.id;
  UPDATE public.invoices SET customer_name = NEW.name WHERE customer_id = NEW.id;
  UPDATE public.checkin_log SET customer_name = NEW.name WHERE customer_id = NEW.id;
  UPDATE public.stores SET name = NEW.name WHERE customer_id = NEW.id AND name = OLD.name;
  -- These records store only the name; skip them when another customer shares the old name.
  IF NOT EXISTS (SELECT 1 FROM public.customers WHERE name = OLD.name AND id <> NEW.id) THEN
    UPDATE public.appointments SET customer_name = NEW.name WHERE customer_name = OLD.name;
    UPDATE public.bag_usage_log SET customer_name = NEW.name WHERE customer_name = OLD.name;
    UPDATE public.case_closures SET customer_name = NEW.name WHERE customer_name = OLD.name;
    UPDATE public.escalations SET customer_name = NEW.name WHERE customer_name = OLD.name;
    UPDATE public.ticket_feedback SET customer_name = NEW.name WHERE customer_name = OLD.name;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.propagate_customer_rename() FROM public, anon, authenticated;
CREATE TRIGGER propagate_customer_rename AFTER UPDATE OF name ON public.customers
FOR EACH ROW EXECUTE FUNCTION public.propagate_customer_rename();

CREATE INDEX IF NOT EXISTS contracts_customer_id_idx ON public.contracts (customer_id);
CREATE INDEX IF NOT EXISTS customer_assets_customer_id_idx ON public.customer_assets (customer_id);
CREATE INDEX IF NOT EXISTS tickets_customer_id_idx ON public.tickets (customer_id);
CREATE INDEX IF NOT EXISTS pm_schedules_customer_id_idx ON public.pm_schedules (customer_id);
