CREATE TABLE public.purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  paddle_transaction_id text NOT NULL UNIQUE,
  paddle_customer_id text,
  price_id text NOT NULL,
  status text NOT NULL DEFAULT 'completed' CHECK (status IN ('completed','refunded')),
  environment text NOT NULL CHECK (environment IN ('sandbox','live')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX purchases_user_idx ON public.purchases (user_id);
GRANT SELECT ON public.purchases TO authenticated;
GRANT ALL ON public.purchases TO service_role;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own purchases select" ON public.purchases FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_app_access(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.purchases WHERE user_id = _uid AND status = 'completed')
      OR EXISTS (SELECT 1 FROM public.profiles WHERE id = _uid AND created_at > now() - interval '7 days');
$$;
REVOKE EXECUTE ON FUNCTION public.has_app_access(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_app_access(uuid) TO authenticated;

DROP POLICY "Own tx insert" ON public.transactions;
DROP POLICY "Own tx update" ON public.transactions;
CREATE POLICY "Own tx insert" ON public.transactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND public.has_app_access(auth.uid()));
CREATE POLICY "Own tx update" ON public.transactions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND public.has_app_access(auth.uid()));