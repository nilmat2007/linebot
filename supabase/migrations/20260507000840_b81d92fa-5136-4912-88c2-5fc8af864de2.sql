
CREATE OR REPLACE FUNCTION public.fill_owner_from_bot()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.owner_id IS NULL AND NEW.bot_id IS NOT NULL THEN
    SELECT owner_id INTO NEW.owner_id FROM public.bots WHERE id = NEW.bot_id;
  END IF;
  RETURN NEW;
END $$;

-- Tables with bot_id column
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['chat_logs','recipients','orders','message_history',
    'credit_accounts','credit_transactions','credit_settings','auto_replies',
    'rich_menus','welcome_templates']
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS fill_owner_%1$s ON public.%1$I', t);
    EXECUTE format('CREATE TRIGGER fill_owner_%1$s BEFORE INSERT ON public.%1$I
      FOR EACH ROW EXECUTE FUNCTION public.fill_owner_from_bot()', t);
  END LOOP;
END $$;

-- order_items: get owner from order
CREATE OR REPLACE FUNCTION public.fill_owner_from_order()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.owner_id IS NULL AND NEW.order_id IS NOT NULL THEN
    SELECT owner_id INTO NEW.owner_id FROM public.orders WHERE id = NEW.order_id;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS fill_owner_order_items ON public.order_items;
CREATE TRIGGER fill_owner_order_items BEFORE INSERT ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.fill_owner_from_order();

-- Fix linter: search_path on existing functions
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;
