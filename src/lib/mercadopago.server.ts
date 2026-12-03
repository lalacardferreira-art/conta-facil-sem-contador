import { decidePayment, type MercadoPagoPaymentLike } from "./mercadopago";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/mercadopago";

export async function mercadopago<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown; idempotencyKey?: string } = {},
): Promise<T> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["MERCADOPAGO_CONNECTION_KEY"];
  if (!lovableKey || !connectionKey) throw new Error("Mercado Pago is not configured");
  const response = await fetch(`${GATEWAY_URL}/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": connectionKey,
      "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!response.ok) {
    const text = await response.text();
    console.error(`Mercado Pago ${path} failed [${response.status}]: ${text}`);
    throw new Error(`Mercado Pago ${path} failed [${response.status}]`);
  }
  return (await response.json()) as T;
}

/** Applies one fetched payment. Refunds always win; completions never reopen a refund. */
let sellerIsTestCache: boolean | null = null;
/** Reads the connected seller account; test users never produce live purchases. */
export async function sellerIsTestUser(): Promise<boolean> {
  if (sellerIsTestCache !== null) return sellerIsTestCache;
  const me = await mercadopago<{ tags?: unknown }>("users/me");
  sellerIsTestCache = Array.isArray(me.tags) && me.tags.includes("test_user");
  return sellerIsTestCache;
}

/** Applies one fetched payment. Refunds always win; completions never reopen a refund; pending never downgrades. */
export async function applyPayment(payment: MercadoPagoPaymentLike): Promise<boolean> {
  const decision = decidePayment(payment, { sellerIsTestUser: await sellerIsTestUser() });
  if (decision.action === "ignore") return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const row = {
    user_id: decision.userId,
    paddle_transaction_id: decision.transactionId,
    paddle_customer_id: null,
    price_id: decision.priceId,
    environment: decision.environment,
    updated_at: new Date().toISOString(),
  };
  if (decision.action === "refund") {
    const { error } = await supabaseAdmin
      .from("purchases")
      .upsert({ ...row, status: "refunded" }, { onConflict: "paddle_transaction_id" });
    if (error) throw error;
    return true;
  }
  if (decision.action === "pending") {
    const { error } = await supabaseAdmin
      .from("purchases")
      .upsert({ ...row, status: "pending" }, { onConflict: "paddle_transaction_id", ignoreDuplicates: true });
    if (error) throw error;
    return true;
  }
  // Completion: insert, or promote only a pending row. Never reopens a refund.
  const { error: insertError } = await supabaseAdmin
    .from("purchases")
    .upsert({ ...row, status: "completed" }, { onConflict: "paddle_transaction_id", ignoreDuplicates: true });
  if (insertError) throw insertError;
  const { error } = await supabaseAdmin
    .from("purchases")
    .update({ status: "completed", updated_at: row.updated_at })
    .eq("paddle_transaction_id", row.paddle_transaction_id)
    .eq("status", "pending");
  if (error) throw error;
  return true;
}

export async function confirmPayment(paymentId: string) {
  const payment = await mercadopago<MercadoPagoPaymentLike>(`v1/payments/${paymentId}`);
  return applyPayment(payment);
}
