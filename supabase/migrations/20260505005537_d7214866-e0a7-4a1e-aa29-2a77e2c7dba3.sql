ALTER TABLE public.rich_menus ADD COLUMN IF NOT EXISTS alias_id text;
CREATE INDEX IF NOT EXISTS idx_rich_menus_alias_id ON public.rich_menus(alias_id);