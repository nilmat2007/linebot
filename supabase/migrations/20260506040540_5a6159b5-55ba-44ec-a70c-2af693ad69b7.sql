
-- =========================================
-- 1) ROLES SYSTEM
-- =========================================
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'user',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT public.has_role(auth.uid(), 'admin') $$;

CREATE POLICY "users view own roles" ON public.user_roles FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- =========================================
-- 2) PROFILES
-- =========================================
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  display_name text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view own or admin" ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "update own or admin" ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "insert own" ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid() OR public.is_admin());
CREATE POLICY "admin delete profiles" ON public.profiles FOR DELETE
  USING (public.is_admin());

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================================
-- 3) PLANS & SUBSCRIPTIONS
-- =========================================
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  max_bots integer NOT NULL DEFAULT 1,
  max_push_per_month integer NOT NULL DEFAULT 100,
  max_recipients integer NOT NULL DEFAULT 100,
  price_monthly numeric NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone view active plans" ON public.plans FOR SELECT USING (is_active OR public.is_admin());
CREATE POLICY "admin manage plans" ON public.plans FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO public.plans (code, name, max_bots, max_push_per_month, max_recipients, price_monthly, sort_order) VALUES
  ('free', 'Free', 1, 100, 100, 0, 1),
  ('pro', 'Pro', 5, 5000, 5000, 299, 2),
  ('business', 'Business', 999, 999999, 999999, 999, 3);

CREATE TABLE public.user_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.plans(id),
  status text NOT NULL DEFAULT 'active',
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  push_used_this_month integer NOT NULL DEFAULT 0,
  cycle_started_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "view own sub" ON public.user_subscriptions FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "admin manage subs" ON public.user_subscriptions FOR ALL
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- =========================================
-- 4) NEW USER TRIGGER (auto profile + first user = admin)
-- =========================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  user_count int;
  free_plan_id uuid;
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));

  SELECT COUNT(*) INTO user_count FROM auth.users;
  IF user_count <= 1 THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  END IF;

  SELECT id INTO free_plan_id FROM public.plans WHERE code = 'free' LIMIT 1;
  IF free_plan_id IS NOT NULL THEN
    INSERT INTO public.user_subscriptions (user_id, plan_id) VALUES (NEW.id, free_plan_id);
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================
-- 5) ADD owner_id TO ALL DATA TABLES
-- =========================================
ALTER TABLE public.bots               ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.templates          ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.recipients         ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.chat_logs          ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.orders             ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.order_items        ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.message_history    ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.auto_replies       ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.rich_menus         ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.welcome_templates  ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.credit_accounts    ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.credit_transactions ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.credit_settings    ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.saved_customers    ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.saved_products     ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.saved_quick_replies ADD COLUMN owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX idx_bots_owner ON public.bots(owner_id);
CREATE INDEX idx_templates_owner ON public.templates(owner_id);
CREATE INDEX idx_recipients_owner ON public.recipients(owner_id);
CREATE INDEX idx_chat_logs_owner ON public.chat_logs(owner_id);
CREATE INDEX idx_orders_owner ON public.orders(owner_id);
CREATE INDEX idx_message_history_owner ON public.message_history(owner_id);
CREATE INDEX idx_auto_replies_owner ON public.auto_replies(owner_id);
CREATE INDEX idx_rich_menus_owner ON public.rich_menus(owner_id);
CREATE INDEX idx_welcome_templates_owner ON public.welcome_templates(owner_id);
CREATE INDEX idx_credit_accounts_owner ON public.credit_accounts(owner_id);

-- =========================================
-- 6) DROP OLD PERMISSIVE POLICIES & ADD OWNER-SCOPED RLS
-- =========================================
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('bots','templates','recipients','chat_logs','orders','order_items',
        'message_history','auto_replies','rich_menus','welcome_templates','credit_accounts',
        'credit_transactions','credit_settings','saved_customers','saved_products',
        'saved_quick_replies','app_settings')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

-- Generic owner_id policies for all owner-scoped tables
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['bots','templates','recipients','chat_logs','orders','order_items',
    'message_history','auto_replies','rich_menus','welcome_templates','credit_accounts',
    'credit_transactions','credit_settings','saved_customers','saved_products','saved_quick_replies']
  LOOP
    EXECUTE format('CREATE POLICY "owner select %1$s" ON public.%1$I FOR SELECT USING (owner_id = auth.uid() OR public.is_admin())', t);
    EXECUTE format('CREATE POLICY "owner insert %1$s" ON public.%1$I FOR INSERT WITH CHECK (owner_id = auth.uid() OR public.is_admin())', t);
    EXECUTE format('CREATE POLICY "owner update %1$s" ON public.%1$I FOR UPDATE USING (owner_id = auth.uid() OR public.is_admin()) WITH CHECK (owner_id = auth.uid() OR public.is_admin())', t);
    EXECUTE format('CREATE POLICY "owner delete %1$s" ON public.%1$I FOR DELETE USING (owner_id = auth.uid() OR public.is_admin())', t);
  END LOOP;
END $$;

-- app_settings: admin only
CREATE POLICY "admin only app_settings select" ON public.app_settings FOR SELECT USING (public.is_admin());
CREATE POLICY "admin only app_settings write" ON public.app_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- =========================================
-- 7) CLAIM ORPHAN DATA FUNCTION (admin only)
-- =========================================
CREATE OR REPLACE FUNCTION public.claim_orphan_data(_target_user uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE counts jsonb := '{}'::jsonb;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin only'; END IF;
  UPDATE public.bots SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.templates SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.recipients SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.chat_logs SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.orders SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.order_items SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.message_history SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.auto_replies SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.rich_menus SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.welcome_templates SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.credit_accounts SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.credit_transactions SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.credit_settings SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.saved_customers SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.saved_products SET owner_id = _target_user WHERE owner_id IS NULL;
  UPDATE public.saved_quick_replies SET owner_id = _target_user WHERE owner_id IS NULL;
  RETURN jsonb_build_object('success', true, 'target_user', _target_user);
END $$;

-- =========================================
-- 8) HELPER: get owner of a bot (for edge functions/webhook)
-- =========================================
CREATE OR REPLACE FUNCTION public.get_bot_owner(_bot_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT owner_id FROM public.bots WHERE id = _bot_id $$;

CREATE TRIGGER plans_updated_at BEFORE UPDATE ON public.plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER user_subs_updated_at BEFORE UPDATE ON public.user_subscriptions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
