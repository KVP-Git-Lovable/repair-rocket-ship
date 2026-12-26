CREATE FUNCTION public.sync_grn_line_stock(_line_id uuid) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  WITH posted AS (
    SELECT item_id, location_id, sum(quantity_change)::int AS qty FROM public.stock_ledger
    WHERE reference_type = 'grn_line' AND reference_id = _line_id GROUP BY item_id, location_id
  ), wanted AS (
    SELECT l.inventory_item_id AS item_id, g.store_id AS location_id,
      CASE WHEN l.accepted_quantity > 0 THEN l.accepted_quantity WHEN l.qa_status = 'pending' THEN l.received_quantity ELSE 0 END AS qty,
      l.batch_number, l.expiry_date, g.grn_number || ' - ' || l.item_name AS notes, g.received_by
    FROM public.grn_line_items l JOIN public.grn g ON g.id = l.grn_id
    WHERE l.id = _line_id AND l.inventory_item_id IS NOT NULL AND g.status IN ('delivered', 'completed')
  )
  INSERT INTO public.stock_ledger (item_id, location_id, transaction_type, quantity_change, reference_id, reference_type, batch_number, expiry_date, notes, created_by)
  SELECT item_id, location_id, 'grn_receipt', COALESCE(w.qty, 0) - COALESCE(p.qty, 0), _line_id, 'grn_line',
         w.batch_number, w.expiry_date, w.notes, COALESCE(w.received_by, 'system')
  FROM posted p FULL JOIN wanted w USING (item_id, location_id)
  WHERE COALESCE(w.qty, 0) <> COALESCE(p.qty, 0);
END $$;

CREATE FUNCTION public.grn_line_stock_trigger() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  PERFORM public.sync_grn_line_stock(CASE WHEN TG_OP = 'DELETE' THEN OLD.id ELSE NEW.id END);
  RETURN NULL;
END $$;
CREATE TRIGGER grn_line_stock AFTER INSERT OR UPDATE OR DELETE ON public.grn_line_items FOR EACH ROW EXECUTE FUNCTION public.grn_line_stock_trigger();

CREATE FUNCTION public.grn_status_stock_trigger() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.sync_grn_line_stock(id) FROM public.grn_line_items WHERE grn_id = NEW.id;
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER grn_status_stock AFTER UPDATE OF status ON public.grn FOR EACH ROW EXECUTE FUNCTION public.grn_status_stock_trigger();
CREATE INDEX ON public.stock_ledger (reference_id);