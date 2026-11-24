import { createFileRoute } from "@tanstack/react-router";
import {
  EventName,
  getPaddleClient,
  verifyWebhook,
  type PaddleEnv,
} from "@/lib/paddle.server";
import {
  approvedRefundTransactionId,
  canCompletedEventApply,
  purchaseIdentityFromTransaction,
  type PurchaseIdentity,
} from "@/lib/purchase";

async function savePurchase(
  identity: PurchaseIdentity,
  status: "completed" | "refunded",
  env: PaddleEnv,
  ignoreCompletedReplay = false,
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("purchases").upsert(
    {
      user_id: identity.userId,
      paddle_transaction_id: identity.transactionId,
      paddle_customer_id: identity.customerId,
      price_id: identity.priceId,
      status,
      environment: env,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "paddle_transaction_id", ignoreDuplicates: ignoreCompletedReplay },
  );
  if (error) throw error;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function handleTransactionCompleted(data: any, env: PaddleEnv) {
  const identity = purchaseIdentityFromTransaction(data);
  if (!identity) {
    console.warn("Skipping transaction: wrong price or missing userId", data.id);
    return;
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: existing, error } = await supabaseAdmin
    .from("purchases")
    .select("status")
    .eq("paddle_transaction_id", identity.transactionId)
    .maybeSingle();
  if (error) throw error;
  if (!canCompletedEventApply(existing?.status)) {
    console.log("Ignoring completed replay for refunded transaction", identity.transactionId);
    return;
  }

  // Ignore duplicate inserts as a second guard against a completion racing a
  // refund. A refunded row must never return to completed.
  await savePurchase(identity, "completed", env, true);
}

// Handles both adjustment.created (automatic approval) and adjustment.updated
// (manual approval), so live and test refunds follow the same rule.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function handleAdjustment(data: any, env: PaddleEnv) {
  const transactionId = approvedRefundTransactionId(data);
  if (!transactionId) return;

  const transaction = await getPaddleClient(env).transactions.get(transactionId);
  const identity = purchaseIdentityFromTransaction(transaction);
  if (!identity) {
    console.warn("Skipping refund: wrong price or missing userId", transactionId);
    return;
  }
  await savePurchase(identity, "refunded", env);
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const envParam = new URL(request.url).searchParams.get("env");
        const env: PaddleEnv = envParam === "live" ? "live" : "sandbox";
        try {
          const event = await verifyWebhook(request, env);
          if (event.eventType === EventName.TransactionCompleted) {
            await handleTransactionCompleted(event.data, env);
          } else if (
            event.eventType === "adjustment.created" ||
            event.eventType === "adjustment.updated"
          ) {
            await handleAdjustment(event.data, env);
          } else {
            console.log("Unhandled event:", event.eventType);
          }
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
