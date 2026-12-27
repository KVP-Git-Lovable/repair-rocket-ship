CREATE TABLE public.service_territories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  cities text[] NOT NULL DEFAULT '{}',
  working_hours text NOT NULL DEFAULT '9 AM - 6 PM',
  working_days text NOT NULL DEFAULT 'Mon-Sat',
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.territory_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  territory_id uuid NOT NULL REFERENCES public.service_territories(id) ON DELETE CASCADE,
  engineer_id uuid NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  membership_type text NOT NULL DEFAULT 'Primary' CHECK (membership_type IN ('Primary', 'Secondary')),
  start_date date,
  end_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT secondary_cover_has_dates CHECK (
    membership_type = 'Primary' OR (start_date IS NOT NULL AND end_date IS NOT NULL AND end_date >= start_date)
  )
);
CREATE UNIQUE INDEX territory_members_one_primary ON public.territory_members (engineer_id) WHERE membership_type = 'Primary';
CREATE INDEX territory_members_territory_idx ON public.territory_members (territory_id);
CREATE INDEX territory_members_engineer_idx ON public.territory_members (engineer_id);

CREATE TABLE public.work_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  asset_category text,
  ticket_category text NOT NULL DEFAULT 'Maintenance',
  duration_mins integer NOT NULL DEFAULT 60 CHECK (duration_mins > 0),
  crew_size integer NOT NULL DEFAULT 1 CHECK (crew_size BETWEEN 1 AND 10),
  required_skills text[] NOT NULL DEFAULT '{}',
  checklist_template_id uuid REFERENCES public.checklist_templates(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX work_types_checklist_idx ON public.work_types (checklist_template_id);

CREATE TABLE public.work_type_parts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_type_id uuid NOT NULL REFERENCES public.work_types(id) ON DELETE CASCADE,
  spare_part_id uuid NOT NULL REFERENCES public.spare_parts(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  UNIQUE (work_type_id, spare_part_id)
);
CREATE INDEX work_type_parts_part_idx ON public.work_type_parts (spare_part_id);

-- Extra engineers on a visit; the lead stays on the appointment itself
CREATE TABLE public.appointment_crew (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.appointments(id) ON DELETE CASCADE,
  engineer_id uuid NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (appointment_id, engineer_id)
);
CREATE INDEX appointment_crew_engineer_idx ON public.appointment_crew (engineer_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_territories, public.territory_members, public.work_types, public.work_type_parts, public.appointment_crew TO authenticated;
GRANT ALL ON public.service_territories, public.territory_members, public.work_types, public.work_type_parts, public.appointment_crew TO service_role;

ALTER TABLE public.service_territories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.territory_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_type_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment_crew ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Signed-in users manage territories" ON public.service_territories FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users manage territory members" ON public.territory_members FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users manage work types" ON public.work_types FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users manage work type parts" ON public.work_type_parts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Signed-in users manage visit crews" ON public.appointment_crew FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TRIGGER touch_service_territories BEFORE UPDATE ON public.service_territories FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_work_types BEFORE UPDATE ON public.work_types FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.tickets ADD COLUMN work_type_id uuid REFERENCES public.work_types(id) ON DELETE SET NULL;
CREATE INDEX tickets_work_type_idx ON public.tickets (work_type_id);

-- Every way of giving a ticket a work type attaches that work type's checklist once
CREATE FUNCTION public.attach_work_type_checklist() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE tpl record; new_checklist uuid;
BEGIN
  SELECT c.id, c.name INTO tpl
  FROM public.work_types w JOIN public.checklist_templates c ON c.id = w.checklist_template_id
  WHERE w.id = NEW.work_type_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  IF EXISTS (SELECT 1 FROM public.ticket_checklists WHERE ticket_id = NEW.id AND template_id = tpl.id) THEN RETURN NEW; END IF;
  INSERT INTO public.ticket_checklists (ticket_id, template_id, template_name)
  VALUES (NEW.id, tpl.id, tpl.name) RETURNING id INTO new_checklist;
  INSERT INTO public.ticket_checklist_items (checklist_id, item_order, title, description, is_required)
  SELECT new_checklist, item_order, title, description, is_required
  FROM public.checklist_template_items WHERE template_id = tpl.id;
  RETURN NEW;
END $$;

CREATE TRIGGER attach_work_type_checklist AFTER INSERT OR UPDATE OF work_type_id ON public.tickets
FOR EACH ROW WHEN (NEW.work_type_id IS NOT NULL) EXECUTE FUNCTION public.attach_work_type_checklist();

-- Books or moves a visit and keeps the ticket in step, all or nothing. First engineer is the lead.
CREATE FUNCTION public.dispatch_job(
  _ticket_id uuid, _appointment_id uuid, _engineer_ids uuid[], _date date, _time text, _duration text
) RETURNS uuid
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE lead_name text; visit uuid; linked_ticket uuid; t record;
BEGIN
  IF coalesce(array_length(_engineer_ids, 1), 0) = 0 THEN RAISE EXCEPTION 'Choose at least one engineer'; END IF;
  SELECT name INTO lead_name FROM public.dispatchers WHERE id = _engineer_ids[1];
  IF lead_name IS NULL THEN RAISE EXCEPTION 'Engineer not found'; END IF;

  IF _appointment_id IS NULL THEN
    SELECT * INTO t FROM public.tickets WHERE id = _ticket_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;
    INSERT INTO public.appointments (title, customer_name, dispatcher_name, appointment_date, appointment_time, duration, location, type, status, ticket_id, ticket_number, created_by)
    VALUES ('Service Visit - ' || t.ticket_number, t.customer_name, lead_name, _date, _time, _duration, t.location_address,
            coalesce(t.ticket_category, 'Service Ticket'), 'Scheduled', t.id, t.ticket_number, auth.uid())
    RETURNING id INTO visit;
    linked_ticket := t.id;
  ELSE
    UPDATE public.appointments
    SET dispatcher_name = lead_name, appointment_date = _date, appointment_time = _time, duration = _duration, updated_at = now()
    WHERE id = _appointment_id
    RETURNING id, ticket_id INTO visit, linked_ticket;
    IF visit IS NULL THEN RAISE EXCEPTION 'Visit not found'; END IF;
  END IF;

  DELETE FROM public.appointment_crew WHERE appointment_id = visit;
  INSERT INTO public.appointment_crew (appointment_id, engineer_id)
  SELECT visit, member FROM unnest(_engineer_ids[2:]) AS member WHERE member <> _engineer_ids[1]
  ON CONFLICT DO NOTHING;

  IF linked_ticket IS NOT NULL THEN
    UPDATE public.tickets SET engineer_name = lead_name, scheduled_date = _date, updated_at = now() WHERE id = linked_ticket;
  END IF;
  RETURN visit;
END $$;