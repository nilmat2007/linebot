-- Add bot_id to recipients
ALTER TABLE public.recipients ADD COLUMN IF NOT EXISTS bot_id uuid;
CREATE INDEX IF NOT EXISTS idx_recipients_bot_line ON public.recipients(bot_id, line_id);

-- Rich menus table
CREATE TABLE IF NOT EXISTS public.rich_menus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id uuid NOT NULL,
  name text NOT NULL,
  chat_bar_text text NOT NULL DEFAULT 'Menu',
  selected boolean NOT NULL DEFAULT false,
  size jsonb NOT NULL DEFAULT '{"width":2500,"height":1686}'::jsonb,
  areas jsonb NOT NULL DEFAULT '[]'::jsonb,
  image_url text,
  line_rich_menu_id text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.rich_menus ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on rich_menus"
ON public.rich_menus FOR ALL
USING (true) WITH CHECK (true);

CREATE TRIGGER update_rich_menus_updated_at
BEFORE UPDATE ON public.rich_menus
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for rich menu images
INSERT INTO storage.buckets (id, name, public)
VALUES ('rich-menus', 'rich-menus', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read rich-menus"
ON storage.objects FOR SELECT
USING (bucket_id = 'rich-menus');

CREATE POLICY "Public upload rich-menus"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'rich-menus');

CREATE POLICY "Public update rich-menus"
ON storage.objects FOR UPDATE
USING (bucket_id = 'rich-menus');

CREATE POLICY "Public delete rich-menus"
ON storage.objects FOR DELETE
USING (bucket_id = 'rich-menus');