
-- Add professional background fields to dispatchers
ALTER TABLE public.dispatchers
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS date_of_joining DATE,
  ADD COLUMN IF NOT EXISTS experience_years NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS qualification TEXT,
  ADD COLUMN IF NOT EXISTS certifications TEXT[],
  ADD COLUMN IF NOT EXISTS specialization TEXT,
  ADD COLUMN IF NOT EXISTS aspiration TEXT,
  ADD COLUMN IF NOT EXISTS region TEXT,
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS competency_score NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS competency_level TEXT DEFAULT 'Early';
