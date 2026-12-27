ALTER TABLE public.tickets
  ADD COLUMN sla_working_hours text,
  ADD COLUMN sla_working_days text;

-- Reads contract text such as '9 AM - 6 PM' and 'Mon-Sat'. Unreadable text means 9-6, Monday to Saturday.
CREATE FUNCTION public.sla_window(_hours text, _days text, OUT start_min integer, OUT end_min integer, OUT days integer[])
LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE
  h text := lower(coalesce(_hours, ''));
  d text := lower(coalesce(_days, ''));
  m text[]; part text; a integer; b integer;
  names text[] := ARRAY['mon','tue','wed','thu','fri','sat','sun'];
BEGIN
  IF h ~ '24\s*[x/*]\s*7|24\s*h' THEN
    start_min := 0; end_min := 1440;
    days := ARRAY[1,2,3,4,5,6,7];
    RETURN;
  END IF;

  m := regexp_match(h, '([0-9]{1,2})(?::([0-9]{2}))?\s*(am|pm)?\s*(?:-|–|—|to)\s*([0-9]{1,2})(?::([0-9]{2}))?\s*(am|pm)?');
  IF m IS NULL THEN
    start_min := 540; end_min := 1080;
  ELSE
    start_min := (CASE WHEN m[3] IS NULL THEN m[1]::integer ELSE m[1]::integer % 12 + CASE WHEN m[3] = 'pm' THEN 12 ELSE 0 END END) * 60 + coalesce(m[2], '0')::integer;
    end_min := (CASE WHEN m[6] IS NULL THEN m[4]::integer ELSE m[4]::integer % 12 + CASE WHEN m[6] = 'pm' THEN 12 ELSE 0 END END) * 60 + coalesce(m[5], '0')::integer;
    IF end_min <= start_min AND m[6] IS NULL AND m[4]::integer <= 12 THEN end_min := end_min + 720; END IF;
    IF end_min <= start_min THEN end_min := end_min + 1440; END IF;  -- overnight shift
  END IF;

  days := '{}';
  IF d ~ 'all|daily|every' THEN
    days := ARRAY[1,2,3,4,5,6,7];
  ELSE
    FOREACH part IN ARRAY regexp_split_to_array(d, ',|&|\sand\s') LOOP
      m := regexp_match(part, '(mon|tue|wed|thu|fri|sat|sun)[a-z]*(?:\s*(?:-|–|—|to)\s*(mon|tue|wed|thu|fri|sat|sun))?');
      CONTINUE WHEN m IS NULL;
      a := array_position(names, m[1]);
      b := coalesce(array_position(names, m[2]), a);
      LOOP
        days := days || a;
        EXIT WHEN a = b;
        a := a % 7 + 1;
      END LOOP;
    END LOOP;
    IF cardinality(days) = 0 THEN days := ARRAY[1,2,3,4,5,6]; END IF;
  END IF;
END $$;

CREATE FUNCTION public.add_working_minutes(_from timestamptz, _mins integer, _hours text, _days text)
RETURNS timestamptz LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE
  w record;
  local_from timestamp := _from AT TIME ZONE 'Asia/Kolkata';
  day date := (_from AT TIME ZONE 'Asia/Kolkata')::date - 1;
  remaining numeric := _mins;
  opens timestamp; closes timestamp; available numeric;
BEGIN
  IF _from IS NULL OR _mins IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO w FROM public.sla_window(_hours, _days);
  FOR i IN 1..3700 LOOP
    IF extract(isodow FROM day)::integer = ANY (w.days) THEN
      opens := greatest(day::timestamp + make_interval(mins => w.start_min), local_from);
      closes := day::timestamp + make_interval(mins => w.end_min);
      IF closes > opens THEN
        available := extract(epoch FROM closes - opens) / 60;
        IF remaining <= available THEN
          RETURN (opens + make_interval(secs => (remaining * 60)::double precision)) AT TIME ZONE 'Asia/Kolkata';
        END IF;
        remaining := remaining - available;
      END IF;
    END IF;
    day := day + 1;
  END LOOP;
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.set_ticket_sla() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE e record; wh text; wd text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'Open' AND NEW.status <> 'Open' AND NEW.responded_at IS NULL THEN
      NEW.responded_at := now();
    END IF;
    IF NEW.priority IS NOT DISTINCT FROM OLD.priority
       AND NEW.asset_name IS NOT DISTINCT FROM OLD.asset_name
       AND NEW.customer_id IS NOT DISTINCT FROM OLD.customer_id
       AND NEW.ticket_type IS NOT DISTINCT FROM OLD.ticket_type
       AND NEW.sla IS NOT DISTINCT FROM OLD.sla
       AND (NEW.ticket_type <> 'Preventive Maintenance' OR NEW.scheduled_date IS NOT DISTINCT FROM OLD.scheduled_date)
    THEN
      RETURN NEW;
    END IF;
  END IF;

  SELECT * INTO e FROM public.ticket_entitlement(NEW.customer_id, NEW.asset_name, NEW.priority, NEW.created_at);
  NEW.contract_id := e.contract_id;
  NEW.sla_working_hours := NULL;
  NEW.sla_working_days := NULL;

  IF NEW.ticket_type = 'Preventive Maintenance' AND NEW.scheduled_date IS NOT NULL THEN
    -- planned visits are due by the end of the planned day
    NEW.response_due_at := NULL;
    NEW.resolution_due_at := (NEW.scheduled_date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata';
    NEW.sla_source := 'pm';
  ELSIF e.contract_id IS NOT NULL THEN
    SELECT coalesce(nullif(c.working_hours, ''), '9 AM - 6 PM'), coalesce(nullif(c.working_days, ''), 'Mon-Sat')
    INTO wh, wd FROM public.contracts c WHERE c.id = e.contract_id;
    NEW.sla_working_hours := wh;
    NEW.sla_working_days := wd;
    NEW.response_due_at := public.add_working_minutes(NEW.created_at, e.response_mins, wh, wd);
    NEW.resolution_due_at := public.add_working_minutes(NEW.created_at, e.resolution_mins, wh, wd);
    NEW.sla_source := e.source;
    NEW.sla := round(e.resolution_mins / 60.0)::text || 'h';
  ELSIF NEW.sla ~ '^[0-9]{1,4}h$' THEN
    NEW.response_due_at := NULL;
    NEW.resolution_due_at := NEW.created_at + make_interval(hours => rtrim(NEW.sla, 'h')::integer);
    NEW.sla_source := 'manual';
  ELSE
    NEW.response_due_at := NULL;
    NEW.resolution_due_at := NULL;
    NEW.sla_source := NULL;
  END IF;
  RETURN NEW;
END $$;

-- Recalculate existing contract tickets
UPDATE public.tickets t SET
  sla_working_hours = s.wh,
  sla_working_days = s.wd,
  response_due_at = public.add_working_minutes(t.created_at, s.response_mins, s.wh, s.wd),
  resolution_due_at = public.add_working_minutes(t.created_at, s.resolution_mins, s.wh, s.wd)
FROM (
  SELECT t2.id, e.response_mins, e.resolution_mins,
         coalesce(nullif(c.working_hours, ''), '9 AM - 6 PM') AS wh,
         coalesce(nullif(c.working_days, ''), 'Mon-Sat') AS wd
  FROM public.tickets t2
  CROSS JOIN LATERAL public.ticket_entitlement(t2.customer_id, t2.asset_name, t2.priority, t2.created_at) e
  JOIN public.contracts c ON c.id = e.contract_id
  WHERE t2.sla_source IN ('contract', 'asset')
) s
WHERE s.id = t.id;