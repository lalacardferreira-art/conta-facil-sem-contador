import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { checkFeatureAccess } from "./entitlement-gate";
import { transactionSaveInputSchema } from "./transaction-write";

const ACCESS_MESSAGE = "Compre o acesso vitalício para lançar e editar seus dados.";
const GENERIC_MESSAGE = "Não foi possível salvar. Tente de novo.";

type WriteResult = { ok: true } | { ok: false; message: string };

async function hasCurrentAccess(
  supabase: Parameters<typeof checkFeatureAccess>[0],
  userId: string,
): Promise<{ allowed: boolean; failed: boolean }> {
  return checkFeatureAccess(supabase, userId, "transactions");
}

export const saveTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => transactionSaveInputSchema.parse(input))
  .handler(async ({ data, context }): Promise<WriteResult> => {
    const access = await hasCurrentAccess(context.supabase, context.userId);
    if (access.failed) return { ok: false, message: GENERIC_MESSAGE };
    if (!access.allowed) return { ok: false, message: ACCESS_MESSAGE };

    const { id, ...values } = data;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (id) {
      const { data: updated, error } = await supabaseAdmin
        .from("transactions")
        .update(values)
        .eq("id", id)
        .eq("user_id", context.userId)
        .select("id")
        .maybeSingle();
      if (error) {
        console.error("[transactions] Update failed", error.code);
        return { ok: false, message: GENERIC_MESSAGE };
      }
      if (!updated) return { ok: false, message: "Lançamento não encontrado." };
    } else {
      const { error } = await supabaseAdmin
        .from("transactions")
        .insert({ ...values, user_id: context.userId });
      if (error) {
        console.error("[transactions] Insert failed", error.code);
        return { ok: false, message: GENERIC_MESSAGE };
      }
    }
    return { ok: true };
  });

export const deleteTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<WriteResult> => {
    const access = await hasCurrentAccess(context.supabase, context.userId);
    if (access.failed) return { ok: false, message: GENERIC_MESSAGE };
    if (!access.allowed) return { ok: false, message: ACCESS_MESSAGE };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: removed, error } = await supabaseAdmin
      .from("transactions")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("[transactions] Delete failed", error.code);
      return { ok: false, message: "Não foi possível apagar. Tente de novo." };
    }
    if (!removed) return { ok: false, message: "Lançamento não encontrado." };
    return { ok: true };
  });
