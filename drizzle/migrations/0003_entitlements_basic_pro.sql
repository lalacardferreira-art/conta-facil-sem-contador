-- Basic purchases may now be recorded as pending (never grants access).
ALTER TABLE public.purchases DROP CONSTRAINT IF EXISTS purchases_status_check;
ALTER TABLE public.purchases ADD CONSTRAINT purchases_status_check CHECK (status IN ('pending','completed','refunded'));

-- Optional Calcula Pro subscription records. No provider is integrated yet; only the server writes here.
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'pro' CHECK (plan IN ('pro')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','cancelled','expired')),
  environment text NOT NULL CHECK (environment IN ('sandbox','live')),
  provider text,
  provider_subscription_id text UNIQUE,
  current_period_end timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX subscriptions_user_env_idx ON public.subscriptions (user_id, environment);
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own subscriptions select" ON public.subscriptions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE TRIGGER subscriptions_set_updated_at BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Pro is active while status is active, or cancelled with paid time left.
CREATE OR REPLACE FUNCTION public.has_pro_access(_uid uuid, _env text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT _env IN ('sandbox','live')
    AND (auth.uid() = _uid OR auth.role() = 'service_role')
    AND EXISTS (
      SELECT 1 FROM public.subscriptions
      WHERE user_id = _uid AND environment = _env AND plan = 'pro'
        AND current_period_end IS NOT NULL AND current_period_end > now()
        AND status IN ('active','cancelled')
    );
$$;
REVOKE ALL ON FUNCTION public.has_pro_access(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_pro_access(uuid, text) TO authenticated, service_role;

-- Basic access: a completed lifetime purchase in this environment, or an active Pro. No free trial.
CREATE OR REPLACE FUNCTION public.has_app_access(_uid uuid, _env text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT _env IN ('sandbox','live')
    AND (auth.uid() = _uid OR auth.role() = 'service_role')
    AND (
      EXISTS (SELECT 1 FROM public.purchases WHERE user_id = _uid AND environment = _env AND status = 'completed')
      OR public.has_pro_access(_uid, _env)
    );
$$;