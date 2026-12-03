import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { accessStateOf, computeEntitlements, type AccessState, type Entitlements } from "./entitlements";
import { getPaddleEnvironment } from "./paddle-environment";
import { BASIC_PRICE_LABEL } from "./plans";
import { LIFETIME_PRICE_ID } from "./purchase";

export const PRICE_ID = LIFETIME_PRICE_ID;
export const PRICE_LABEL = BASIC_PRICE_LABEL;
export type { AccessState };

/** Client UX only; the server re-checks with has_app_access / has_pro_access. */
export const entitlementsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["access", userId],
    queryFn: async (): Promise<{ entitlements: Entitlements; access: AccessState }> => {
      const env = getPaddleEnvironment();
      const [purchases, subs] = await Promise.all([
        supabase.from("purchases").select("status").eq("user_id", userId).eq("environment", env),
        supabase
          .from("subscriptions")
          .select("status, current_period_end")
          .eq("user_id", userId)
          .eq("environment", env)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      if (purchases.error) throw purchases.error;
      if (subs.error) throw subs.error;
      const entitlements = computeEntitlements({
        purchaseStatuses: (purchases.data ?? []).map((p) => p.status),
        subscription: subs.data
          ? { status: subs.data.status, currentPeriodEnd: subs.data.current_period_end }
          : null,
        now: new Date(),
      });
      return { entitlements, access: accessStateOf(entitlements) };
    },
  });

export const accessQuery = (userId: string) =>
  queryOptions({ ...entitlementsQuery(userId), select: (d) => d.access });
