import { createFileRoute } from "@tanstack/react-router";
import { verifyWebhook, EventName, type PaddleEnv } from "@/lib/paddle.server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function handleTransactionCompleted(data: any, env: PaddleEnv) {
  const userId = data.customData?.userId;
  const priceId = data.items?.[0]?.price?.importMeta?.externalId;
  if (!userId || !priceId) {
    console.warn("Skipping transaction: missing userId or externalId", data.id);
    return;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("purchases").upsert(
    {
      user_id: userId,
      paddle_transaction_id: data.id,
      paddle_customer_id: data.customerId ?? null,
      price_id: priceId,
      status: "completed",
      environment: env,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "paddle_transaction_id" },
  );
  if (error) throw error;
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
