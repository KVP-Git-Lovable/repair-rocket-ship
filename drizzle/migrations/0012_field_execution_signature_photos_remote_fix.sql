ALTER TABLE public.case_closures
  ADD COLUMN signature_data text,
  ADD COLUMN signed_by_name text,
  ADD COLUMN signed_at timestamptz;

ALTER TABLE public.escalations
  ADD COLUMN triage_outcome text CHECK (triage_outcome IN ('Fixed remotely', 'Needs site visit', 'Could not connect')),
  ADD COLUMN triage_notes text,
  ADD COLUMN recommended_parts jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE INDEX IF NOT EXISTS escalations_ticket_id_idx ON public.escalations (ticket_id);

CREATE TABLE public.service_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  stage text NOT NULL CHECK (stage IN ('before', 'after')),
  storage_path text NOT NULL,
  file_url text NOT NULL,
  uploaded_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX service_photos_ticket_id_idx ON public.service_photos (ticket_id);
GRANT SELECT, INSERT, DELETE ON public.service_photos TO authenticated;
GRANT ALL ON public.service_photos TO service_role;
ALTER TABLE public.service_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users view service photos" ON public.service_photos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Signed-in users add service photos" ON public.service_photos FOR INSERT TO authenticated WITH CHECK (uploaded_by = auth.uid());
CREATE POLICY "Signed-in users delete service photos" ON public.service_photos FOR DELETE TO authenticated USING (true);

CREATE POLICY "Signed-in users view service photo files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'service-photos');
CREATE POLICY "Signed-in users upload service photo files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'service-photos');
CREATE POLICY "Signed-in users delete service photo files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'service-photos');

-- Records how a remote fix attempt ended, and everything that follows from it, in one go.
CREATE FUNCTION public.finish_remote_fix(_call_id uuid, _outcome text, _notes text, _parts jsonb DEFAULT '[]'::jsonb)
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
    INSERT INTO public.case_closures (ticket_id, ticket_number, customer_name, closure_type, resolution_summary, labor_hours, closed_by)
    VALUES (t.id, t.ticket_number, t.customer_name, 'Resolved', note, 0, auth.uid());
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.finish_remote_fix(uuid, text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.finish_remote_fix(uuid, text, text, jsonb) TO authenticated;