ALTER TABLE public.tickets
  ADD COLUMN contract_id uuid REFERENCES public.contracts(id) ON DELETE SET NULL,
  ADD COLUMN response_due_at timestamptz,
  ADD COLUMN resolution_due_at timestamptz,
  ADD COLUMN responded_at timestamptz,
  ADD COLUMN sla_source text;
CREATE INDEX tickets_contract_id_idx ON public.tickets (contract_id);
CREATE INDEX tickets_status_due_idx ON public.tickets (status, resolution_due_at);

-- Which contract covers a ticket, and the response/fix targets for its priority.
CREATE FUNCTION public.ticket_entitlement(_customer_id uuid, _asset_name text, _priority text, _at timestamptz)
RETURNS TABLE (contract_id uuid, contract_number text, response_mins integer, resolution_mins integer, source text)
LANGUAGE sql STABLE SET search_path = public AS $$
  WITH p AS (
    SELECT (_at AT TIME ZONE 'Asia/Kolkata')::date AS day,
           CASE _priority WHEN 'Critical' THEN 'p1' WHEN 'High' THEN 'p2' WHEN 'Low' THEN 'p4' ELSE 'p3' END AS pkey
  ), a AS (
    SELECT ca.id, ca.contract_id FROM customer_assets ca
    WHERE ca.customer_id = _customer_id AND ca.asset_name = _asset_name
    ORDER BY ca.created_at LIMIT 1
  )
  SELECT c.id,
         c.contract_number,
         round(coalesce(
           CASE WHEN x.same_sla_pm = false THEN x.custom_sla_response_hours * 60 END,
           (c.priority_sla -> p.pkey ->> 'response_mins')::numeric,
           c.sla_response_hours * 60))::integer,
         round(coalesce(
           CASE WHEN x.same_sla_pm = false THEN x.custom_sla_resolution_hours * 60 END,
           (c.priority_sla -> p.pkey ->> 'resolution_hrs')::numeric * 60,
           c.sla_resolution_hours * 60))::integer,
         CASE WHEN x.same_sla_pm = false AND x.custom_sla_resolution_hours IS NOT NULL THEN 'asset' ELSE 'contract' END
  FROM contracts c
  CROSS JOIN p
  LEFT JOIN a ON true
  LEFT JOIN LATERAL (
    SELECT cv.id, cv.same_sla_pm, cv.custom_sla_response_hours, cv.custom_sla_resolution_hours
    FROM contract_covered_assets cv
    WHERE cv.contract_id = c.id AND (cv.customer_asset_id = a.id OR cv.asset_name = _asset_name)
    LIMIT 1
  ) x ON true
  WHERE c.customer_id = _customer_id
    AND c.status NOT IN ('Draft', 'Cancelled', 'Terminated', 'Suspended')
    AND p.day BETWEEN c.start_date AND c.end_date
    AND (
      coalesce(_asset_name, '') = ''
      OR a.contract_id = c.id
      OR x.id IS NOT NULL
      OR c.asset_name = _asset_name
      -- a contract that names no equipment covers the whole customer
      OR (coalesce(c.asset_name, '') = ''
          AND NOT EXISTS (SELECT 1 FROM contract_covered_assets v WHERE v.contract_id = c.id)
          AND NOT EXISTS (SELECT 1 FROM customer_assets v WHERE v.contract_id = c.id))
    )
  ORDER BY (a.contract_id = c.id) DESC NULLS LAST, (x.id IS NOT NULL) DESC, c.start_date DESC, c.id
  LIMIT 1
$$;

CREATE FUNCTION public.set_ticket_sla() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE e record;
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

  IF NEW.ticket_type = 'Preventive Maintenance' AND NEW.scheduled_date IS NOT NULL THEN
    -- planned visits are due by the end of the planned day
    NEW.response_due_at := NULL;
    NEW.resolution_due_at := (NEW.scheduled_date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata';
    NEW.sla_source := 'pm';
  ELSIF e.contract_id IS NOT NULL THEN
    NEW.response_due_at := NEW.created_at + make_interval(mins => e.response_mins);
    NEW.resolution_due_at := NEW.created_at + make_interval(mins => e.resolution_mins);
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

CREATE TRIGGER trg_ticket_sla BEFORE INSERT OR UPDATE ON public.tickets
FOR EACH ROW EXECUTE FUNCTION public.set_ticket_sla();

CREATE FUNCTION public.mark_ticket_responded() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  UPDATE public.tickets SET responded_at = NEW.check_in_time
  WHERE id = NEW.ticket_id AND responded_at IS NULL;
  RETURN NEW;
END $$;

CREATE TRIGGER trg_checkin_responded AFTER INSERT ON public.checkin_log
FOR EACH ROW WHEN (NEW.ticket_id IS NOT NULL) EXECUTE FUNCTION public.mark_ticket_responded();

-- Fill existing tickets
UPDATE public.tickets t SET
  contract_id = s.contract_id,
  response_due_at = CASE WHEN s.pm THEN NULL ELSE t.created_at + make_interval(mins => s.response_mins) END,
  resolution_due_at = CASE
    WHEN s.pm THEN (t.scheduled_date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata'
    WHEN s.contract_id IS NOT NULL THEN t.created_at + make_interval(mins => s.resolution_mins)
    WHEN t.sla ~ '^[0-9]{1,4}h$' THEN t.created_at + make_interval(hours => rtrim(t.sla, 'h')::integer)
  END,
  sla_source = CASE
    WHEN s.pm THEN 'pm'
    WHEN s.contract_id IS NOT NULL THEN s.source
    WHEN t.sla ~ '^[0-9]{1,4}h$' THEN 'manual'
  END,
  responded_at = (SELECT min(c.check_in_time) FROM public.checkin_log c WHERE c.ticket_id = t.id)
FROM (
  SELECT t2.id, e.contract_id, e.response_mins, e.resolution_mins, e.source,
         (t2.ticket_type = 'Preventive Maintenance' AND t2.scheduled_date IS NOT NULL) AS pm
  FROM public.tickets t2
  LEFT JOIN LATERAL public.ticket_entitlement(t2.customer_id, t2.asset_name, t2.priority, t2.created_at) e ON true
) s
WHERE s.id = t.id;

-- Charges on a ticket
CREATE TABLE public.ticket_line_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  line_type text NOT NULL CHECK (line_type IN ('part', 'labour', 'travel', 'callout', 'other')),
  description text NOT NULL,
  spare_part_id uuid REFERENCES public.spare_parts(id) ON DELETE SET NULL,
  quantity numeric NOT NULL CHECK (quantity > 0),
  unit_price numeric NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  coverage_override text CHECK (coverage_override IN ('covered', 'billable')),
  bag_usage_id uuid UNIQUE REFERENCES public.bag_usage_log(id) ON DELETE CASCADE,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  billed_amount numeric,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ticket_line_items_ticket_idx ON public.ticket_line_items (ticket_id);
CREATE INDEX ticket_line_items_invoice_idx ON public.ticket_line_items (invoice_id);
CREATE INDEX ticket_line_items_part_idx ON public.ticket_line_items (spare_part_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ticket_line_items TO authenticated;
GRANT ALL ON public.ticket_line_items TO service_role;
ALTER TABLE public.ticket_line_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view ticket charges" ON public.ticket_line_items FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can add ticket charges" ON public.ticket_line_items FOR INSERT TO authenticated WITH CHECK (invoice_id IS NULL);
CREATE POLICY "Authenticated can edit unbilled charges" ON public.ticket_line_items FOR UPDATE TO authenticated USING (invoice_id IS NULL) WITH CHECK (true);
CREATE POLICY "Authenticated can delete unbilled manual charges" ON public.ticket_line_items FOR DELETE TO authenticated USING (invoice_id IS NULL AND bag_usage_id IS NULL);

-- A part recorded as used on a ticket becomes a charge
CREATE FUNCTION public.add_usage_charge() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE sp record; bag_sku text;
BEGIN
  SELECT sku INTO bag_sku FROM public.bag_inventory WHERE id = NEW.bag_inventory_id;
  SELECT id, coalesce(nullif(selling_price, 0), unit_price, 0) AS price INTO sp
  FROM public.spare_parts
  WHERE sku = bag_sku OR lower(name) = lower(NEW.part_name)
  ORDER BY (sku = bag_sku) DESC NULLS LAST LIMIT 1;
  INSERT INTO public.ticket_line_items (ticket_id, line_type, description, spare_part_id, quantity, unit_price, bag_usage_id, created_at)
  VALUES (NEW.ticket_id, 'part', NEW.part_name, sp.id, NEW.quantity_used, coalesce(sp.price, 0), NEW.id, NEW.used_at);
  RETURN NEW;
END $$;

CREATE TRIGGER trg_usage_charge AFTER INSERT ON public.bag_usage_log
FOR EACH ROW WHEN (NEW.ticket_id IS NOT NULL AND NEW.quantity_used > 0) EXECUTE FUNCTION public.add_usage_charge();

INSERT INTO public.ticket_line_items (ticket_id, line_type, description, spare_part_id, quantity, unit_price, bag_usage_id, created_at)
SELECT u.ticket_id, 'part', u.part_name, sp.id, u.quantity_used, coalesce(sp.price, 0), u.id, u.used_at
FROM public.bag_usage_log u
LEFT JOIN public.bag_inventory b ON b.id = u.bag_inventory_id
LEFT JOIN LATERAL (
  SELECT s.id, coalesce(nullif(s.selling_price, 0), s.unit_price, 0) AS price
  FROM public.spare_parts s
  WHERE s.sku = b.sku OR lower(s.name) = lower(u.part_name)
  ORDER BY (s.sku = b.sku) DESC NULLS LAST LIMIT 1
) sp ON true
WHERE u.ticket_id IS NOT NULL AND u.quantity_used > 0;

-- Record a part from an engineer's bag against a ticket, in one step
CREATE FUNCTION public.record_ticket_part_usage(_ticket_id uuid, _bag_inventory_id uuid, _quantity integer)
RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE bag public.bag_inventory%ROWTYPE; tk public.tickets%ROWTYPE;
BEGIN
  SELECT * INTO tk FROM public.tickets WHERE id = _ticket_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;
  SELECT * INTO bag FROM public.bag_inventory WHERE id = _bag_inventory_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Part not found in this bag'; END IF;
  IF _quantity IS NULL OR _quantity < 1 THEN RAISE EXCEPTION 'Quantity must be at least 1'; END IF;
  IF bag.quantity < _quantity THEN RAISE EXCEPTION 'Only % left in this bag', bag.quantity; END IF;
  UPDATE public.bag_inventory SET quantity = quantity - _quantity, last_updated = now() WHERE id = bag.id;
  INSERT INTO public.bag_usage_log (bag_inventory_id, dispatcher_id, part_name, quantity_used, ticket_id, ticket_number, customer_name)
  VALUES (bag.id, bag.dispatcher_id, bag.part_name, _quantity, tk.id, tk.ticket_number, tk.customer_name);
END $$;

-- Turn a ticket's unbilled charges into one draft invoice. _lines: [{"id": uuid, "billable": number}]
CREATE FUNCTION public.create_ticket_invoice(_ticket_id uuid, _lines jsonb, _tax_percent numeric, _due_date date)
RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE tk public.tickets%ROWTYPE; found_count integer; subtotal numeric; tax_amount numeric; yr text; seq integer; inv uuid; detail jsonb;
BEGIN
  SELECT * INTO tk FROM public.tickets WHERE id = _ticket_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;

  SELECT count(*), round(coalesce(sum(x.billable), 0), 2),
         jsonb_agg(jsonb_build_object('type', l.line_type, 'description', l.description, 'quantity', l.quantity,
                                      'unit_price', l.unit_price, 'amount', round(x.billable, 2)) ORDER BY l.created_at)
  INTO found_count, subtotal, detail
  FROM jsonb_to_recordset(_lines) AS x(id uuid, billable numeric)
  JOIN public.ticket_line_items l ON l.id = x.id
  WHERE l.ticket_id = _ticket_id AND l.invoice_id IS NULL AND x.billable >= 0 AND x.billable <= l.quantity * l.unit_price + 0.01;

  IF found_count IS DISTINCT FROM jsonb_array_length(_lines) THEN
    RAISE EXCEPTION 'Some charges have changed or were already billed. Refresh and try again.';
  END IF;
  IF subtotal <= 0 THEN RAISE EXCEPTION 'Nothing to invoice: these charges are covered by the contract'; END IF;

  tax_amount := round(subtotal * coalesce(_tax_percent, 0) / 100, 2);
  PERFORM pg_advisory_xact_lock(hashtext('invoice_number'));
  yr := to_char(now() AT TIME ZONE 'Asia/Kolkata', 'YYYY');
  SELECT coalesce(max((regexp_match(invoice_number, '^INV-' || yr || '-([0-9]+)$'))[1]::integer), 0) + 1
  INTO seq FROM public.invoices;

  INSERT INTO public.invoices (invoice_number, customer_id, customer_name, ticket_id, ticket_number, amount, tax, total, status, due_date, items, created_by)
  VALUES ('INV-' || yr || '-' || lpad(seq::text, 3, '0'), tk.customer_id, tk.customer_name, tk.id, tk.ticket_number,
          subtotal, tax_amount, subtotal + tax_amount, 'Draft', _due_date, detail, auth.uid())
  RETURNING id INTO inv;

  UPDATE public.ticket_line_items l SET invoice_id = inv, billed_amount = round(x.billable, 2), updated_at = now()
  FROM jsonb_to_recordset(_lines) AS x(id uuid, billable numeric)
  WHERE l.id = x.id;
  RETURN inv;
END $$;

CREATE FUNCTION public.service_dashboard(_days integer)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = public AS $$
  WITH since AS (SELECT now() - make_interval(days => greatest(_days, 1)) AS t),
  open_tickets AS (SELECT * FROM tickets WHERE status <> 'Resolved'),
  done AS (SELECT tk.* FROM tickets tk, since WHERE tk.status = 'Resolved' AND tk.closed_at >= since.t),
  fix AS (
    SELECT (SELECT count(*) FROM checkin_log c WHERE c.ticket_id = d.id) <= 1
       AND (SELECT count(*) FROM appointments a WHERE a.ticket_id = d.id AND a.status = 'Completed') <= 1
       AND NOT EXISTS (SELECT 1 FROM case_closures cc WHERE cc.ticket_id = d.id AND cc.follow_up_required)
       AND NOT EXISTS (SELECT 1 FROM tickets r WHERE r.id <> d.id AND r.customer_id = d.customer_id AND r.asset_name = d.asset_name
                       AND r.ticket_type = 'Issue' AND r.created_at > d.closed_at AND r.created_at <= d.closed_at + interval '30 days') AS first_time
    FROM done d WHERE d.ticket_type <> 'Preventive Maintenance'
  )
  SELECT jsonb_build_object(
    'open', (SELECT count(*) FROM open_tickets),
    'critical_open', (SELECT count(*) FROM open_tickets WHERE priority = 'Critical'),
    'breached', (SELECT count(*) FROM open_tickets WHERE resolution_due_at < now()),
    'due_soon', (SELECT count(*) FROM open_tickets WHERE resolution_due_at >= now() AND resolution_due_at < now() + interval '4 hours'),
    'resolved', (SELECT count(*) FROM done),
    'sla_measured', (SELECT count(*) FROM done WHERE resolution_due_at IS NOT NULL),
    'sla_met', (SELECT count(*) FROM done WHERE closed_at <= resolution_due_at),
    'response_measured', (SELECT count(*) FROM done WHERE response_due_at IS NOT NULL AND responded_at IS NOT NULL),
    'response_met', (SELECT count(*) FROM done WHERE responded_at <= response_due_at),
    'first_time_measured', (SELECT count(*) FROM fix),
    'first_time_fixed', (SELECT count(*) FROM fix WHERE first_time),
    'avg_resolution_hours', (SELECT avg(extract(epoch FROM closed_at - created_at)) / 3600 FROM done WHERE ticket_type <> 'Preventive Maintenance'),
    'csat', (SELECT avg(f.rating) FROM ticket_feedback f, since WHERE f.created_at >= since.t),
    'csat_count', (SELECT count(f.rating) FROM ticket_feedback f, since WHERE f.created_at >= since.t)
  )
$$;