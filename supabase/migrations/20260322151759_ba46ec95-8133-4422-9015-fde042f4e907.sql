
ALTER TABLE public.contracts 
  ADD COLUMN IF NOT EXISTS spares_max_value numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS consumables_included boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS consumables_list text;
