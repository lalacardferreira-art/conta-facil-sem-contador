import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getPaddleEnvironment } from "./paddle-environment";
import { LIFETIME_PRICE_ID } from "./purchase";

export const PRICE_ID = LIFETIME_PRICE_ID;
export const PRICE_LABEL = "R$ 29,90";
export const TRIAL_DAYS = 7;
const DAY = 86_400_000;

/** Whole days of free trial left (0 when over). */
export function trialDaysLeft(accountCreatedAt: Date, now: Date): number {
  const end = accountCreatedAt.getTime() + TRIAL_DAYS * DAY;
  return Math.max(0, Math.ceil((end - now.getTime()) / DAY));
}

export type AccessState =
  | { kind: "paid" }
  | { kind: "trial"; daysLeft: number }
  | { kind: "locked" };

export function accessState(hasPurchase: boolean, accountCreatedAt: Date, now: Date): AccessState {
  if (hasPurchase) return { kind: "paid" };
  const daysLeft = trialDaysLeft(accountCreatedAt, now);
  return daysLeft > 0 ? { kind: "trial", daysLeft } : { kind: "locked" };
}

export const accessQuery = (userId: string) =>
  queryOptions({
    queryKey: ["access", userId],
    queryFn: async (): Promise<AccessState> => {
      const [purchase, profile] = await Promise.all([
        supabase
          .from("purchases")
          .select("id")
          .eq("user_id", userId)
          .eq("environment", getPaddleEnvironment())
          .eq("status", "completed")
          .limit(1)
          .maybeSingle(),
        supabase.from("profiles").select("created_at").eq("id", userId).maybeSingle(),
      ]);
      if (purchase.error) throw purchase.error;
      if (profile.error) throw profile.error;
      const created = profile.data ? new Date(profile.data.created_at) : new Date();
      return accessState(!!purchase.data, created, new Date());
    },
  });
