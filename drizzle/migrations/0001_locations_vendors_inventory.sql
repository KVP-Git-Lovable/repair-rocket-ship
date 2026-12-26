
CREATE TABLE public.stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location_type text NOT NULL DEFAULT 'warehouse',
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  address text,
  city text,
  manager text,
  phone text,
  status text NOT NULL DEFAULT 'active',
  is_restricted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.stores IS 'Locations master (warehouses, branches, customer sites)';

CREATE TABLE public.vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  vendor_type text NOT NULL DEFAULT 'supplier',
  category text NOT NULL,
  contact_person text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.vendor_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  contact_person text NOT NULL,
  designation text,
  email text NOT NULL,
  phone text NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.spare_parts
  ADD COLUMN barcode text,
  ADD COLUMN unit text NOT NULL DEFAULT 'pcs',
  ADD COLUMN vendor_id uuid REFERENCES public.vendors(id) ON DELETE SET NULL,
  ADD COLUMN selling_price numeric NOT NULL DEFAULT 0,
  ADD COLUMN expiry_tracking boolean NOT NULL DEFAULT false,
  ADD COLUMN status text NOT NULL DEFAULT 'active',
  ADD COLUMN rate_validity_date date,
  ADD COLUMN rate_validity_days integer;

CREATE VIEW public.inventory_items WITH (security_invoker = true) AS
  SELECT id, name, sku, category, unit_price AS unit_cost, selling_price, min_stock, max_stock, stock_qty,
         barcode, unit, status, vendor_id, expiry_tracking, rate_validity_date, rate_validity_days,
         location, supplier, created_at, updated_at
  FROM public.spare_parts;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_items TO authenticated;
GRANT ALL ON public.inventory_items TO service_role;

CREATE TABLE public.requisitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requisition_number text NOT NULL UNIQUE,
  store_id uuid NOT NULL REFERENCES public.stores(id),
  source_warehouse_id uuid REFERENCES public.stores(id),
  requested_by text NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  required_by date,
  priority text NOT NULL DEFAULT 'normal',
  status text NOT NULL DEFAULT 'pending',
  notes text,
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.requisition_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requisition_id uuid NOT NULL REFERENCES public.requisitions(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.spare_parts(id),
  quantity_requested integer NOT NULL,
  quantity_approved integer,
  quantity_shipped integer,
  quantity_received integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.grn (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grn_number text NOT NULL UNIQUE,
  store_id uuid NOT NULL REFERENCES public.stores(id),
  requisition_id uuid REFERENCES public.requisitions(id) ON DELETE SET NULL,
  received_by text NOT NULL,
  received_by_user_id uuid,
  received_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending',
  notes text,
  verified_by text,
  verified_at timestamptz,
  qa_status text NOT NULL DEFAULT 'pending',
  qa_notes text,
  qa_overall_result text,
  qa_performed_by text,
  qa_performed_at timestamptz,
  requires_manager_review boolean NOT NULL DEFAULT false,
  manager_decision text,
  manager_comments text,
  manager_decision_by text,
  manager_decision_at timestamptz,
  return_to_vendor_flagged boolean NOT NULL DEFAULT false,
  return_to_vendor_quantity integer,
  return_to_vendor_reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.grn_line_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grn_id uuid NOT NULL REFERENCES public.grn(id) ON DELETE CASCADE,
  inventory_item_id uuid REFERENCES public.spare_parts(id),
  item_name text NOT NULL,
  expected_quantity integer NOT NULL DEFAULT 0,
  received_quantity integer NOT NULL DEFAULT 0,
  accepted_quantity integer NOT NULL DEFAULT 0,
  rejected_quantity integer NOT NULL DEFAULT 0,
  qa_status text NOT NULL DEFAULT 'pending',
  rejection_reason text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.grn_qa_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'general',
  is_mandatory boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.grn_qa_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grn_id uuid NOT NULL REFERENCES public.grn(id) ON DELETE CASCADE,
  criteria_id uuid NOT NULL REFERENCES public.grn_qa_criteria(id),
  result text NOT NULL DEFAULT 'pending',
  remarks text,
  checked_by text,
  checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (grn_id, criteria_id)
);
CREATE TABLE public.reason_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL,
  accounting_impact text NOT NULL,
  requires_approval boolean DEFAULT false,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.stock_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  adjustment_number text NOT NULL UNIQUE,
  adjustment_type text NOT NULL,
  item_id uuid NOT NULL REFERENCES public.spare_parts(id),
  store_id uuid REFERENCES public.stores(id),
  warehouse_id uuid REFERENCES public.stores(id),
  reason_code_id uuid NOT NULL REFERENCES public.reason_codes(id),
  system_quantity integer NOT NULL,
  physical_quantity integer NOT NULL,
  variance integer NOT NULL,
  unit_cost numeric NOT NULL DEFAULT 0,
  total_value numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  notes text,
  created_by text NOT NULL,
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.stock_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.spare_parts(id),
  location_id uuid NOT NULL REFERENCES public.stores(id),
  location_type text NOT NULL DEFAULT 'store',
  transaction_type text NOT NULL,
  quantity_change integer NOT NULL,
  unit_cost numeric NOT NULL DEFAULT 0,
  reference_id uuid,
  reference_type text,
  batch_number text,
  expiry_date date,
  notes text,
  created_by text NOT NULL DEFAULT 'system',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.consumption_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id),
  item_id uuid NOT NULL REFERENCES public.spare_parts(id),
  quantity integer NOT NULL,
  purpose text NOT NULL,
  logged_by text NOT NULL,
  consumed_by text,
  consumption_date timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.rtv (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rtv_number text NOT NULL UNIQUE,
  vendor_id uuid REFERENCES public.vendors(id),
  store_id uuid REFERENCES public.stores(id),
  warehouse_id uuid REFERENCES public.stores(id),
  reason text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'pending',
  total_value numeric NOT NULL DEFAULT 0,
  created_by text NOT NULL,
  approved_by text,
  shipped_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.rtv_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rtv_id uuid NOT NULL REFERENCES public.rtv(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.spare_parts(id),
  quantity integer NOT NULL,
  unit_cost numeric NOT NULL DEFAULT 0,
  reason text NOT NULL,
  batch_number text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.store_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_number text NOT NULL UNIQUE,
  from_store_id uuid NOT NULL REFERENCES public.stores(id),
  to_store_id uuid NOT NULL REFERENCES public.stores(id),
  status text NOT NULL DEFAULT 'pending',
  priority text NOT NULL DEFAULT 'normal',
  requested_by text NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  approved_by text,
  approved_at timestamptz,
  dispatched_at timestamptz,
  received_by text,
  received_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.store_transfer_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_id uuid NOT NULL REFERENCES public.store_transfers(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.spare_parts(id),
  quantity_requested integer NOT NULL,
  quantity_approved integer,
  quantity_sent integer,
  quantity_received integer,
  unit_cost numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['stores','vendors','vendor_contacts','requisitions','requisition_items','grn','grn_line_items',
    'grn_qa_criteria','grn_qa_results','reason_codes','stock_adjustments','stock_ledger','consumption_logs','rtv','rtv_items',
    'store_transfers','store_transfer_items'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "Signed-in users manage %s" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t, t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['stores','vendors','vendor_contacts','requisitions','grn_line_items','grn_qa_criteria','store_transfers'] LOOP
    EXECUTE format('CREATE TRIGGER touch_%s BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()', t, t);
  END LOOP;
END $$;

CREATE INDEX ON public.stores (customer_id);
CREATE INDEX ON public.vendor_contacts (vendor_id);
CREATE INDEX ON public.spare_parts (vendor_id);
CREATE INDEX ON public.requisitions (store_id);
CREATE INDEX ON public.requisitions (source_warehouse_id);
CREATE INDEX ON public.requisition_items (requisition_id);
CREATE INDEX ON public.requisition_items (item_id);
CREATE INDEX ON public.grn (store_id);
CREATE INDEX ON public.grn (requisition_id);
CREATE INDEX ON public.grn_line_items (grn_id);
CREATE INDEX ON public.grn_line_items (inventory_item_id);
CREATE INDEX ON public.grn_qa_results (criteria_id);
CREATE INDEX ON public.stock_adjustments (item_id);
CREATE INDEX ON public.stock_adjustments (store_id);
CREATE INDEX ON public.stock_adjustments (warehouse_id);
CREATE INDEX ON public.stock_adjustments (reason_code_id);
CREATE INDEX ON public.stock_ledger (item_id);
CREATE INDEX ON public.stock_ledger (location_id);
CREATE INDEX ON public.consumption_logs (store_id);
CREATE INDEX ON public.consumption_logs (item_id);
CREATE INDEX ON public.rtv (vendor_id);
CREATE INDEX ON public.rtv (store_id);
CREATE INDEX ON public.rtv (warehouse_id);
CREATE INDEX ON public.rtv_items (rtv_id);
CREATE INDEX ON public.rtv_items (item_id);
CREATE INDEX ON public.store_transfers (from_store_id);
CREATE INDEX ON public.store_transfers (to_store_id);
CREATE INDEX ON public.store_transfer_items (transfer_id);
CREATE INDEX ON public.store_transfer_items (item_id);

INSERT INTO public.stores (name, location_type) VALUES ('Main Warehouse', 'warehouse');

INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, unit_cost, notes)
SELECT p.id, s.id, 'opening_balance', p.stock_qty, p.unit_price, 'Opening balance'
FROM public.spare_parts p, public.stores s
WHERE p.stock_qty <> 0 AND s.name = 'Main Warehouse';

INSERT INTO public.reason_codes (code, name, category, accounting_impact, requires_approval) VALUES
('DMG','Damaged Goods','shrinkage','write_off',true),
('EXP','Expired Stock','shrinkage','write_off',false),
('THF','Theft / Pilferage','shrinkage','write_off',true),
('CNT','Counting Error','adjustment','adjustment',false),
('RCV','Received Excess','surplus','adjustment',false),
('RET','Customer Return','surplus','adjustment',false),
('TRF','Location Transfer','transfer','transfer',false),
('SAM','Sample / Display','consumption','expense',false),
('WAS','Wastage','shrinkage','write_off',true),
('OTH','Other','adjustment','adjustment',true);

INSERT INTO public.grn_qa_criteria (name, description, category, sort_order) VALUES
('Packaging Intact','Outer and inner packaging is undamaged','packaging',1),
('Seal Unbroken','Tamper seals are intact','packaging',2),
('Correct Quantity','Received quantity matches invoice/PO','quantity',3),
('Labeling Correct','Labels match product description and are readable','documentation',4),
('Expiry Date Valid','Parts are within acceptable shelf life','quality',5),
('Temperature Compliance','Items maintained at required temperature during transit','temperature',6),
('Invoice Matches PO','Invoice details match the purchase order','documentation',7),
('No Visible Damage','Items show no visible signs of damage or defects','quality',8),
('Certificate of Analysis','Test/quality certificate provided where required','documentation',9),
('Batch/Lot Number Recorded','Batch and lot numbers are clearly marked','documentation',10);

-- Keep the spare part's on-hand quantity in step with stock movements
CREATE FUNCTION public.apply_stock_movement() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.transaction_type <> 'opening_balance' THEN
    UPDATE public.spare_parts
      SET stock_qty = stock_qty + NEW.quantity_change,
          last_restocked = CASE WHEN NEW.transaction_type = 'grn_receipt' THEN current_date ELSE last_restocked END
      WHERE id = NEW.item_id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER apply_stock_movement AFTER INSERT ON public.stock_ledger FOR EACH ROW EXECUTE FUNCTION public.apply_stock_movement();

CREATE FUNCTION public.open_spare_part_stock() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE loc uuid;
BEGIN
  IF NEW.stock_qty <> 0 THEN
    SELECT id INTO loc FROM public.stores WHERE location_type = 'warehouse' ORDER BY created_at LIMIT 1;
    IF loc IS NOT NULL THEN
      INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, unit_cost, notes)
      VALUES (NEW.id, loc, 'opening_balance', NEW.stock_qty, NEW.unit_price, 'Opening balance');
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER open_spare_part_stock AFTER INSERT ON public.spare_parts FOR EACH ROW EXECUTE FUNCTION public.open_spare_part_stock();

CREATE FUNCTION public.post_consumption_stock() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, reference_id, reference_type, notes, created_by)
  VALUES (NEW.item_id, NEW.store_id, 'consumption', -NEW.quantity, NEW.id, 'consumption', NEW.purpose, NEW.logged_by);
  RETURN NEW;
END $$;
CREATE TRIGGER post_consumption_stock AFTER INSERT ON public.consumption_logs FOR EACH ROW EXECUTE FUNCTION public.post_consumption_stock();

CREATE FUNCTION public.post_adjustment_stock() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'approved' AND OLD.status IS DISTINCT FROM 'approved' AND NEW.variance <> 0
     AND COALESCE(NEW.store_id, NEW.warehouse_id) IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.stock_ledger WHERE reference_id = NEW.id AND reference_type = 'adjustment') THEN
    INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, unit_cost, reference_id, reference_type, notes, created_by)
    VALUES (NEW.item_id, COALESCE(NEW.store_id, NEW.warehouse_id), 'adjustment', NEW.variance, NEW.unit_cost, NEW.id, 'adjustment', NEW.adjustment_number, NEW.created_by);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER post_adjustment_stock AFTER UPDATE ON public.stock_adjustments FOR EACH ROW EXECUTE FUNCTION public.post_adjustment_stock();

CREATE FUNCTION public.post_rtv_stock() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'shipped' AND OLD.status IS DISTINCT FROM 'shipped'
     AND COALESCE(NEW.store_id, NEW.warehouse_id) IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.stock_ledger WHERE reference_id = NEW.id AND reference_type = 'rtv') THEN
    INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, unit_cost, reference_id, reference_type, notes, created_by)
    SELECT item_id, COALESCE(NEW.store_id, NEW.warehouse_id), 'rtv', -quantity, unit_cost, NEW.id, 'rtv', NEW.rtv_number, NEW.created_by
    FROM public.rtv_items WHERE rtv_id = NEW.id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER post_rtv_stock AFTER UPDATE ON public.rtv FOR EACH ROW EXECUTE FUNCTION public.post_rtv_stock();

CREATE FUNCTION public.post_transfer_stock() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.dispatched_at IS NOT NULL AND OLD.dispatched_at IS NULL THEN
    INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, unit_cost, reference_id, reference_type, notes, created_by)
    SELECT item_id, NEW.from_store_id, 'transfer_out', -COALESCE(quantity_sent, quantity_requested), unit_cost, NEW.id, 'transfer', NEW.transfer_number, NEW.requested_by
    FROM public.store_transfer_items WHERE transfer_id = NEW.id;
  END IF;
  IF NEW.received_at IS NOT NULL AND OLD.received_at IS NULL THEN
    INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, unit_cost, reference_id, reference_type, notes, created_by)
    SELECT item_id, NEW.to_store_id, 'transfer_in', COALESCE(quantity_received, quantity_sent, quantity_requested), unit_cost, NEW.id, 'transfer', NEW.transfer_number, NEW.requested_by
    FROM public.store_transfer_items WHERE transfer_id = NEW.id;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER post_transfer_stock AFTER UPDATE ON public.store_transfers FOR EACH ROW EXECUTE FUNCTION public.post_transfer_stock();
