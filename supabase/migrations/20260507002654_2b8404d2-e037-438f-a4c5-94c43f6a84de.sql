
-- 1) Storage policies: drop any permissive write policies and add authenticated-only ones
-- Read remains public for both buckets.

-- Clean any existing object policies that may be over-permissive for these buckets
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT polname FROM pg_policy
    WHERE polrelid = 'storage.objects'::regclass
      AND (polname ILIKE '%bot-avatars%' OR polname ILIKE '%rich-menus%' OR polname ILIKE '%bot avatars%' OR polname ILIKE '%rich menus%')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', r.polname);
  END LOOP;
END $$;

-- Public read
CREATE POLICY "bot-avatars public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'bot-avatars');

CREATE POLICY "rich-menus public read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'rich-menus');

-- Authenticated-only write/update/delete
CREATE POLICY "bot-avatars auth insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'bot-avatars');

CREATE POLICY "bot-avatars auth update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'bot-avatars')
  WITH CHECK (bucket_id = 'bot-avatars');

CREATE POLICY "bot-avatars auth delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'bot-avatars');

CREATE POLICY "rich-menus auth insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'rich-menus');

CREATE POLICY "rich-menus auth update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'rich-menus')
  WITH CHECK (bucket_id = 'rich-menus');

CREATE POLICY "rich-menus auth delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'rich-menus');

-- 2) Revoke EXECUTE from anon/public on internal SECURITY DEFINER helpers
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_bot_owner(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.fill_owner_from_bot() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fill_owner_from_order() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;

-- claim_orphan_data must remain callable by admins (signed-in)
REVOKE EXECUTE ON FUNCTION public.claim_orphan_data(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_orphan_data(uuid) TO authenticated;

-- Allow signed-in users to call role/admin checks (used by RLS via SECURITY DEFINER, but also from app)
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_bot_owner(uuid) TO authenticated;
