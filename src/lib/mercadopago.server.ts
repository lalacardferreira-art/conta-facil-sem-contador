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
export async function applyPayment(payment: MercadoPagoPaymentLike): Promise<boolean> {
  const decision = decidePayment(payment);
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
  const { error } = await supabaseAdmin
    .from("purchases")
    .upsert({ ...row, status: "completed" }, { onConflict: "paddle_transaction_id", ignoreDuplicates: true });
  if (error) throw error;
  return true;
}

export async function confirmPayment(paymentId: string) {
  const payment = await mercadopago<MercadoPagoPaymentLike>(`v1/payments/${paymentId}`);
  return applyPayment(payment);
}
