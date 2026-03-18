
-- Add ticket_type and closed_at to tickets
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS ticket_type text NOT NULL DEFAULT 'Issue';
ALTER TABLE public.tickets ADD COLUMN IF NOT EXISTS closed_at timestamp with time zone;

-- Create trigger to auto-set closed_at when status changes to Resolved
CREATE OR REPLACE FUNCTION public.set_ticket_closed_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'Resolved' AND (OLD.status IS DISTINCT FROM 'Resolved') THEN
    NEW.closed_at := now();
  END IF;
  IF NEW.status != 'Resolved' AND OLD.status = 'Resolved' THEN
    NEW.closed_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_set_ticket_closed_at
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_ticket_closed_at();
