DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['employee_offboarding','manager_feedback_entries','employee_performance_records',
    'performance_reviews','performance_goals','employee_attachments','employee_feedback'] LOOP
    EXECUTE format('ALTER POLICY "View %s" ON public.%I USING ((select public.can_manage_hr((select auth.uid()))))', t, t);
  END LOOP;
END $$;
ALTER POLICY "HR adds employee_feedback" ON public.employee_feedback WITH CHECK ((select public.can_manage_hr((select auth.uid()))));

CREATE OR REPLACE FUNCTION public.post_adjustment_stock() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status <> 'approved' OR NEW.variance = 0 OR COALESCE(NEW.store_id, NEW.warehouse_id) IS NULL THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'approved' THEN RETURN NEW; END IF;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.stock_ledger WHERE reference_id = NEW.id AND reference_type = 'adjustment') THEN
    INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, unit_cost, reference_id, reference_type, notes, created_by)
    VALUES (NEW.item_id, COALESCE(NEW.store_id, NEW.warehouse_id), 'adjustment', NEW.variance, NEW.unit_cost, NEW.id, 'adjustment', NEW.adjustment_number, NEW.created_by);
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER post_adjustment_stock ON public.stock_adjustments;
CREATE TRIGGER post_adjustment_stock AFTER INSERT OR UPDATE ON public.stock_adjustments FOR EACH ROW EXECUTE FUNCTION public.post_adjustment_stock();

CREATE OR REPLACE FUNCTION public.post_consumption_stock() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  -- one consumption at a time per part and location, so two people cannot use the same stock
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.item_id::text || NEW.store_id::text, 0));
  IF NEW.quantity <= 0 OR NEW.quantity > (SELECT COALESCE(sum(quantity_change), 0) FROM public.stock_ledger
                                          WHERE item_id = NEW.item_id AND location_id = NEW.store_id) THEN
    RAISE EXCEPTION 'Not enough stock at this location';
  END IF;
  INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, reference_id, reference_type, notes, created_by)
  VALUES (NEW.item_id, NEW.store_id, 'consumption', -NEW.quantity, NEW.id, 'consumption', NEW.purpose, NEW.logged_by);
  RETURN NEW;
END $$;