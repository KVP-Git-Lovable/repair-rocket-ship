ALTER POLICY "HR adds app_settings" ON public.app_settings WITH CHECK (
  (key NOT IN ('closure_rules', 'visit_rules') AND (SELECT public.can_manage_hr((SELECT auth.uid()))))
  OR (key IN ('closure_rules', 'visit_rules') AND (SELECT public.is_app_admin((SELECT auth.uid())))));
ALTER POLICY "HR updates app_settings" ON public.app_settings USING (
  (key NOT IN ('closure_rules', 'visit_rules') AND (SELECT public.can_manage_hr((SELECT auth.uid()))))
  OR (key IN ('closure_rules', 'visit_rules') AND (SELECT public.is_app_admin((SELECT auth.uid())))))
WITH CHECK (
  (key NOT IN ('closure_rules', 'visit_rules') AND (SELECT public.can_manage_hr((SELECT auth.uid()))))
  OR (key IN ('closure_rules', 'visit_rules') AND (SELECT public.is_app_admin((SELECT auth.uid())))));
ALTER POLICY "HR deletes app_settings" ON public.app_settings USING (
  (key NOT IN ('closure_rules', 'visit_rules') AND (SELECT public.can_manage_hr((SELECT auth.uid()))))
  OR (key IN ('closure_rules', 'visit_rules') AND (SELECT public.is_app_admin((SELECT auth.uid())))));

-- True when the company requires a remote attempt and this ticket has not had one.
CREATE FUNCTION public.remote_fix_pending(_ticket_id uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_settings WHERE key = 'visit_rules' AND value->>'require_remote_fix' = 'true')
    AND EXISTS (SELECT 1 FROM public.tickets WHERE id = _ticket_id AND ticket_type <> 'Preventive Maintenance')
    AND NOT EXISTS (SELECT 1 FROM public.escalations WHERE ticket_id = _ticket_id AND triage_outcome IS NOT NULL)
    AND NOT EXISTS (SELECT 1 FROM public.checkin_log WHERE ticket_id = _ticket_id)
$$;
REVOKE ALL ON FUNCTION public.remote_fix_pending(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remote_fix_pending(uuid) TO authenticated, service_role;

CREATE FUNCTION public.enforce_remote_fix_first() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.ticket_id IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.ticket_id IS NOT DISTINCT FROM OLD.ticket_id THEN RETURN NEW; END IF;
  IF public.remote_fix_pending(NEW.ticket_id) THEN
    RAISE EXCEPTION 'Try a remote fix on this ticket before booking a site visit';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER enforce_remote_fix_first BEFORE INSERT OR UPDATE OF ticket_id ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_remote_fix_first();