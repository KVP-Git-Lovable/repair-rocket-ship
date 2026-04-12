ALTER TABLE public.contract_templates
  ADD COLUMN IF NOT EXISTS terms text,
  ADD COLUMN IF NOT EXISTS asset_category text;