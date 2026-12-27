ALTER TABLE public.case_closures
  ADD COLUMN closed_remotely boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT case_closures_signature_has_name CHECK (signature_data IS NULL OR nullif(btrim(signed_by_name), '') IS NOT NULL);
CREATE INDEX IF NOT EXISTS case_closures_ticket_id_idx ON public.case_closures (ticket_id);

-- Admins: the admin role, or the "Admin" role given in Settings > Users (only admins can assign it).
CREATE FUNCTION public.is_app_admin(_user_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.has_role(_user_id, 'admin') OR EXISTS (
    SELECT 1 FROM public.profiles p JOIN public.user_roles_master r ON r.id = p.role_id
    WHERE p.id = _user_id AND r.name = 'Admin'
  )
$$;
REVOKE ALL ON FUNCTION public.is_app_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_app_admin(uuid) TO authenticated, service_role;

ALTER POLICY "HR adds app_settings" ON public.app_settings WITH CHECK (
  (key <> 'closure_rules' AND (SELECT public.can_manage_hr((SELECT auth.uid()))))
  OR (key = 'closure_rules' AND (SELECT public.is_app_admin((SELECT auth.uid())))));
ALTER POLICY "HR updates app_settings" ON public.app_settings USING (
  (key <> 'closure_rules' AND (SELECT public.can_manage_hr((SELECT auth.uid()))))
  OR (key = 'closure_rules' AND (SELECT public.is_app_admin((SELECT auth.uid())))))
WITH CHECK (
  (key <> 'closure_rules' AND (SELECT public.can_manage_hr((SELECT auth.uid()))))
  OR (key = 'closure_rules' AND (SELECT public.is_app_admin((SELECT auth.uid())))));
ALTER POLICY "HR deletes app_settings" ON public.app_settings USING (
  (key <> 'closure_rules' AND (SELECT public.can_manage_hr((SELECT auth.uid()))))
  OR (key = 'closure_rules' AND (SELECT public.is_app_admin((SELECT auth.uid())))));

CREATE FUNCTION public.enforce_closure_signature() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.signature_data IS NULL
     AND EXISTS (SELECT 1 FROM public.app_settings WHERE key = 'closure_rules' AND value->>'allow_unsigned' = 'false')
     AND NOT (NEW.closed_remotely AND EXISTS (
       SELECT 1 FROM public.escalations WHERE ticket_id = NEW.ticket_id AND triage_outcome = 'Fixed remotely'))
  THEN
    RAISE EXCEPTION 'The customer''s signature is required to close this case';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER enforce_closure_signature BEFORE INSERT OR UPDATE OF signature_data ON public.case_closures
  FOR EACH ROW EXECUTE FUNCTION public.enforce_closure_signature();

ALTER POLICY "Signed-in users add service photos" ON public.service_photos WITH CHECK (uploaded_by = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.finish_remote_fix(_call_id uuid, _outcome text, _notes text, _parts jsonb DEFAULT '[]'::jsonb)
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE c record; t record; note text := nullif(btrim(coalesce(_notes, '')), '');
BEGIN
  IF _outcome IS NULL OR _outcome NOT IN ('Fixed remotely', 'Needs site visit', 'Could not connect') THEN
    RAISE EXCEPTION 'Choose an outcome';
  END IF;
  SELECT * INTO c FROM public.escalations WHERE id = _call_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Video call not found'; END IF;
  IF c.triage_outcome IS NOT NULL THEN RAISE EXCEPTION 'This call already has an outcome'; END IF;
  SELECT * INTO t FROM public.tickets WHERE id = c.ticket_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;
  IF _outcome = 'Fixed remotely' THEN
    IF note IS NULL THEN RAISE EXCEPTION 'Describe how it was fixed'; END IF;
    IF t.status = 'Resolved' THEN RAISE EXCEPTION 'This ticket is already resolved'; END IF;
  END IF;

  UPDATE public.escalations SET
    triage_outcome = _outcome,
    triage_notes = note,
    recommended_parts = CASE WHEN _outcome = 'Needs site visit' THEN coalesce(_parts, '[]'::jsonb) ELSE '[]'::jsonb END,
    video_call_completed = (_outcome <> 'Could not connect'),
    status = CASE WHEN _outcome = 'Could not connect' THEN 'Closed' ELSE 'Resolved' END,
    updated_at = now()
  WHERE id = _call_id;

  IF _outcome = 'Needs site visit' THEN
    UPDATE public.tickets SET support_mode = 'Site Visit', responded_at = coalesce(responded_at, now()), updated_at = now()
    WHERE id = t.id;
  ELSIF _outcome = 'Fixed remotely' THEN
    UPDATE public.tickets SET status = 'Resolved', support_mode = 'Phone Support', responded_at = coalesce(responded_at, now()), updated_at = now()
    WHERE id = t.id;
    UPDATE public.appointments SET status = 'Cancelled', updated_at = now()
    WHERE ticket_id = t.id AND status = 'Scheduled';
    INSERT INTO public.case_closures (ticket_id, ticket_number, customer_name, closure_type, resolution_summary, labor_hours, closed_by, closed_remotely)
    VALUES (t.id, t.ticket_number, t.customer_name, 'Resolved', note, 0, auth.uid(), true);
  END IF;
END $$;