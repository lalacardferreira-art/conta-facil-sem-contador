import { getPaddleEnvironment } from "./paddle-environment";
import { isProFeature, type Feature } from "./entitlements";

type RpcClient = {
  rpc: (
    fn: "has_app_access" | "has_pro_access",
    args: { _uid: string; _env: "sandbox" | "live" },
  ) => PromiseLike<{ data: boolean | null; error: { code?: string } | null }>;
};

/** Server-side gate. Use in every server function that serves a feature. */
export async function checkFeatureAccess(
  supabase: RpcClient,
  userId: string,
  feature: Feature,
): Promise<{ allowed: boolean; failed: boolean }> {
  const fn = isProFeature(feature) ? "has_pro_access" : "has_app_access";
  const { data, error } = await supabase.rpc(fn, { _uid: userId, _env: getPaddleEnvironment() });
  if (error) console.error(`[entitlements] ${fn} failed`, error.code);
  return { allowed: data === true, failed: Boolean(error) };
}
