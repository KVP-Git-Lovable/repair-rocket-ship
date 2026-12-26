ALTER TABLE public.spare_parts ADD COLUMN product_id uuid REFERENCES public.products(id) ON DELETE SET NULL;
CREATE INDEX ON public.spare_parts (product_id);
CREATE OR REPLACE VIEW public.inventory_items WITH (security_invoker = true) AS
  SELECT id, name, sku, category, unit_price AS unit_cost, selling_price, min_stock, max_stock, stock_qty,
         barcode, unit, status, vendor_id, expiry_tracking, rate_validity_date, rate_validity_days,
         location, supplier, created_at, updated_at, product_id AS asset_master_id
  FROM public.spare_parts;
ALTER TABLE public.grn_line_items ADD COLUMN batch_number text, ADD COLUMN expiry_date date;