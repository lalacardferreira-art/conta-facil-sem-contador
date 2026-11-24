import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { DELETE_ACCOUNT_CONFIRMATION } from "./account";

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ confirmation: z.literal(DELETE_ACCOUNT_CONFIRMATION) }).parse(input),
  )
  .handler(async ({ context }) => {
    // The verified bearer token owns this operation. The auth-user deletion
    // cascades through the profile to that user's purchases and transactions.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if (error) {
      console.error("[account] Delete failed", error.code);
      throw new Error("Não foi possível excluir a conta. Tente de novo.");
    }
    return { ok: true };
  });
