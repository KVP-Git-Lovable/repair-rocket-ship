
-- Add engineer (field technician) fields to tickets - separate from dispatcher (coordinator)
ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS engineer_name TEXT,
  ADD COLUMN IF NOT EXISTS engineer_id UUID REFERENCES public.dispatchers(id);

-- Create certifications table
CREATE TABLE public.engineer_certifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  dispatcher_id UUID NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  certification_name TEXT NOT NULL,
  issuing_authority TEXT,
  certification_number TEXT,
  issue_date DATE,
  expiry_date DATE,
  status TEXT NOT NULL DEFAULT 'Active',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.engineer_certifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view engineer_certifications" ON public.engineer_certifications FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert engineer_certifications" ON public.engineer_certifications FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update engineer_certifications" ON public.engineer_certifications FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete engineer_certifications" ON public.engineer_certifications FOR DELETE TO authenticated USING (true);

-- Create competency recalculation function (security definer to avoid RLS issues)
CREATE OR REPLACE FUNCTION public.recalculate_engineer_competency()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_engineer_name TEXT;
  v_engineer_id UUID;
  v_ticket_count INT;
  v_resolved_count INT;
  v_resolution_rate NUMERIC;
  v_avg_rating NUMERIC;
  v_avg_proficiency NUMERIC;
  v_experience NUMERIC;
  v_score INT;
  v_level TEXT;
BEGIN
  -- Get engineer info from the ticket
  v_engineer_name := COALESCE(NEW.engineer_name, NEW.dispatcher_name);
  v_engineer_id := COALESCE(NEW.engineer_id, NEW.dispatcher_id);
  
  IF v_engineer_name IS NULL AND v_engineer_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Count tickets for this engineer
  SELECT COUNT(*), COUNT(*) FILTER (WHERE status = 'Resolved')
  INTO v_ticket_count, v_resolved_count
  FROM tickets
  WHERE (engineer_name = v_engineer_name OR dispatcher_name = v_engineer_name);

  v_resolution_rate := CASE WHEN v_ticket_count > 0 THEN (v_resolved_count::NUMERIC / v_ticket_count) * 100 ELSE 0 END;

  -- Get avg feedback rating
  SELECT COALESCE(AVG(tf.rating), 0)
  INTO v_avg_rating
  FROM ticket_feedback tf
  JOIN tickets t ON tf.ticket_id = t.id
  WHERE t.engineer_name = v_engineer_name OR t.dispatcher_name = v_engineer_name;

  -- Get avg skill proficiency
  IF v_engineer_id IS NOT NULL THEN
    SELECT COALESCE(AVG(proficiency_level), 0)
    INTO v_avg_proficiency
    FROM engineer_skills
    WHERE dispatcher_id = v_engineer_id;

    SELECT COALESCE(experience_years, 0)
    INTO v_experience
    FROM dispatchers
    WHERE id = v_engineer_id;
  ELSE
    v_avg_proficiency := 0;
    v_experience := 0;
  END IF;

  -- Calculate weighted score
  v_score := LEAST(100, ROUND(
    (v_resolution_rate * 0.30) +
    (v_avg_rating * 20 * 0.25) +
    (v_avg_proficiency * 20 * 0.25) +
    (LEAST(v_experience, 10) * 10 * 0.20)
  ));

  -- Determine level
  IF v_score >= 70 THEN v_level := 'Expert';
  ELSIF v_score >= 40 THEN v_level := 'Building Competency';
  ELSE v_level := 'Early';
  END IF;

  -- Update dispatcher record
  IF v_engineer_id IS NOT NULL THEN
    UPDATE dispatchers
    SET competency_score = v_score, competency_level = v_level, tickets_resolved = v_resolved_count
    WHERE id = v_engineer_id;
  ELSE
    UPDATE dispatchers
    SET competency_score = v_score, competency_level = v_level, tickets_resolved = v_resolved_count
    WHERE name = v_engineer_name;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger on tickets for status changes
CREATE TRIGGER trg_recalculate_competency
AFTER INSERT OR UPDATE OF status ON public.tickets
FOR EACH ROW
EXECUTE FUNCTION public.recalculate_engineer_competency();
