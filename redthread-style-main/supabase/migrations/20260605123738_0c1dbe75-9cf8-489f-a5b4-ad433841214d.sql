
ALTER TABLE public.brands ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT '#C8102E';

CREATE OR REPLACE FUNCTION public.decrement_variant_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.variant_id IS NOT NULL THEN
    UPDATE public.product_variants
    SET stock = GREATEST(0, stock - NEW.quantity)
    WHERE id = NEW.variant_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_variant_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.variant_id IS NOT NULL THEN
    UPDATE public.product_variants
    SET stock = stock + OLD.quantity
    WHERE id = OLD.variant_id;
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS order_items_decrement_stock ON public.order_items;
CREATE TRIGGER order_items_decrement_stock
AFTER INSERT ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.decrement_variant_stock();

DROP TRIGGER IF EXISTS order_items_restore_stock ON public.order_items;
CREATE TRIGGER order_items_restore_stock
AFTER DELETE ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.restore_variant_stock();
