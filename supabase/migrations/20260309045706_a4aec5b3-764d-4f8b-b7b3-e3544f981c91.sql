
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS location_address TEXT;
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS latitude NUMERIC(10,7);
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS longitude NUMERIC(10,7);
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS asset_name TEXT;
