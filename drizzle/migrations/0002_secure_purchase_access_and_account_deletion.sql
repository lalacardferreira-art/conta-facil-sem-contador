-- Preserve the existing one-argument helper as a safe live-only default.
CREATE OR REPLACE FUNCTION public.has_app_access(_uid uuid, _env text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT _env IN ('sandbox', 'live')
    AND (auth.uid() = _uid OR auth.role() = 'service_role')
    AND (
      EXISTS (
        SELECT 1 FROM public.purchases
        WHERE user_id = _uid
          AND environment = _env
          AND status = 'completed'
      )
      OR EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = _uid
          AND created_at > now() - interval '7 days'
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.has_app_access(_uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.has_app_access(_uid, 'live');
$$;

REVOKE ALL ON FUNCTION public.has_app_access(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_app_access(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_app_access(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_app_access(uuid, text) TO authenticated, service_role;

-- Transaction writes now require the authenticated server write path, which
-- supplies the deployment environment and verifies the caller's entitlement.
DROP POLICY IF EXISTS "Own tx insert" ON public.transactions;
DROP POLICY IF EXISTS "Own tx update" ON public.transactions;
DROP POLICY IF EXISTS "Own tx delete" ON public.transactions;
REVOKE INSERT, UPDATE, DELETE ON public.transactions FROM authenticated;

-- New and existing matched rows are owned by a profile. Deleting the auth user
-- cascades to the profile and then to that customer's purchases and entries.
ALTER TABLE public.purchases
  ADD CONSTRAINT purchases_user_profile_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
ALTER TABLE public.purchases VALIDATE CONSTRAINT purchases_user_profile_fkey;

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_user_profile_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;

CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER purchases_set_updated_at
BEFORE UPDATE ON public.purchases
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();