
-- Skill Master table
CREATE TABLE IF NOT EXISTS public.skill_master (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  skill_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  description TEXT,
  brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'skill_master' AND policyname = 'Authenticated can view skill_master') THEN
    ALTER TABLE public.skill_master ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Authenticated can view skill_master" ON public.skill_master FOR SELECT TO authenticated USING (true);
    CREATE POLICY "Authenticated can insert skill_master" ON public.skill_master FOR INSERT TO authenticated WITH CHECK (true);
    CREATE POLICY "Authenticated can update skill_master" ON public.skill_master FOR UPDATE TO authenticated USING (true);
    CREATE POLICY "Authenticated can delete skill_master" ON public.skill_master FOR DELETE TO authenticated USING (true);
  END IF;
END $$;

-- Competency Framework table
CREATE TABLE IF NOT EXISTS public.competency_framework (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  level_name TEXT NOT NULL,
  min_score INTEGER NOT NULL DEFAULT 0,
  max_score INTEGER NOT NULL DEFAULT 100,
  description TEXT,
  requirements TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  color TEXT DEFAULT '#6b7280',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'competency_framework' AND policyname = 'Authenticated can view competency_framework') THEN
    ALTER TABLE public.competency_framework ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Authenticated can view competency_framework" ON public.competency_framework FOR SELECT TO authenticated USING (true);
    CREATE POLICY "Authenticated can insert competency_framework" ON public.competency_framework FOR INSERT TO authenticated WITH CHECK (true);
    CREATE POLICY "Authenticated can update competency_framework" ON public.competency_framework FOR UPDATE TO authenticated USING (true);
    CREATE POLICY "Authenticated can delete competency_framework" ON public.competency_framework FOR DELETE TO authenticated USING (true);
  END IF;
END $$;

-- Engineer Availability table
CREATE TABLE IF NOT EXISTS public.engineer_availability (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  dispatcher_id UUID NOT NULL REFERENCES public.dispatchers(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'Available',
  start_time TEXT DEFAULT '09:00',
  end_time TEXT DEFAULT '18:00',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(dispatcher_id, date)
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'engineer_availability' AND policyname = 'Authenticated can view engineer_availability') THEN
    ALTER TABLE public.engineer_availability ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Authenticated can view engineer_availability" ON public.engineer_availability FOR SELECT TO authenticated USING (true);
    CREATE POLICY "Authenticated can insert engineer_availability" ON public.engineer_availability FOR INSERT TO authenticated WITH CHECK (true);
    CREATE POLICY "Authenticated can update engineer_availability" ON public.engineer_availability FOR UPDATE TO authenticated USING (true);
    CREATE POLICY "Authenticated can delete engineer_availability" ON public.engineer_availability FOR DELETE TO authenticated USING (true);
  END IF;
END $$;

-- Add reports_to to dispatchers
ALTER TABLE public.dispatchers ADD COLUMN IF NOT EXISTS reports_to UUID REFERENCES public.dispatchers(id) ON DELETE SET NULL;

-- Add skill_master_id and brand_id to engineer_skills
ALTER TABLE public.engineer_skills ADD COLUMN IF NOT EXISTS skill_master_id UUID REFERENCES public.skill_master(id) ON DELETE SET NULL;
ALTER TABLE public.engineer_skills ADD COLUMN IF NOT EXISTS brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL;

-- Add customer contact and skill ratings to ticket_feedback (customer_name already exists)
ALTER TABLE public.ticket_feedback ADD COLUMN IF NOT EXISTS customer_phone TEXT;
ALTER TABLE public.ticket_feedback ADD COLUMN IF NOT EXISTS customer_email TEXT;
ALTER TABLE public.ticket_feedback ADD COLUMN IF NOT EXISTS skill_ratings JSONB DEFAULT '[]'::jsonb;

-- Seed default competency levels (only if empty)
INSERT INTO public.competency_framework (level_name, min_score, max_score, description, requirements, sort_order, color)
SELECT * FROM (VALUES
  ('Novice', 0, 20, 'New to the field, learning fundamentals', 'Basic training completed', 1, '#ef4444'),
  ('Beginner', 21, 40, 'Handles simple tasks with guidance', 'Min 5 tickets resolved, 1 certification', 2, '#f97316'),
  ('Intermediate', 41, 60, 'Works independently on standard issues', 'Min 20 tickets, avg rating 3+', 3, '#eab308'),
  ('Advanced', 61, 80, 'Handles complex issues, mentors juniors', 'Min 50 tickets, avg rating 4+, 3 certifications', 4, '#22c55e'),
  ('Expert', 81, 100, 'Subject matter expert, leads initiatives', 'Min 100 tickets, avg rating 4.5+, 5 certifications', 5, '#3b82f6')
) AS v(level_name, min_score, max_score, description, requirements, sort_order, color)
WHERE NOT EXISTS (SELECT 1 FROM public.competency_framework LIMIT 1);
