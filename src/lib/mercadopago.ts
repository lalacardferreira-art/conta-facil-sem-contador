import { BASIC_PRICE_BRL } from "./plans";
import { LIFETIME_PRICE_ID } from "./purchase";

export const LIFETIME_PRICE_BRL = BASIC_PRICE_BRL;
export const LIFETIME_TITLE = "Calcula Pronto · acesso vitalício";

export interface MercadoPagoPaymentLike {
  id?: unknown;
  status?: unknown;
  currency_id?: unknown;
  transaction_amount?: unknown;
  external_reference?: unknown;
  live_mode?: unknown;
}

export type PaymentDecision =
  | {
      action: "complete" | "refund" | "pending";
      transactionId: string;
      userId: string;
      priceId: typeof LIFETIME_PRICE_ID;
      environment: "sandbox" | "live";
    }
  | { action: "ignore" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Access is granted only for an approved R$ 29,90 BRL payment tied to a user.
 * A payment counts as live only when Mercado Pago says live_mode AND the connected
 * seller is not a test user (test-user payments can report live_mode=true).
 */
export function decidePayment(
  payment: MercadoPagoPaymentLike,
  opts: { sellerIsTestUser: boolean },
): PaymentDecision {
  const id = typeof payment.id === "number" || typeof payment.id === "string" ? String(payment.id) : "";
  const userId = typeof payment.external_reference === "string" ? payment.external_reference : "";
  if (!/^\d+$/.test(id) || !UUID.test(userId)) return { action: "ignore" };
  const base = {
    transactionId: `mp_${id}`,
    userId,
    priceId: LIFETIME_PRICE_ID as typeof LIFETIME_PRICE_ID,
    environment: payment.live_mode === true && !opts.sellerIsTestUser ? ("live" as const) : ("sandbox" as const),
  };
  if (payment.status === "refunded" || payment.status === "charged_back") {
    return { action: "refund", ...base };
  }
  if (
    payment.status === "approved" &&
    payment.currency_id === "BRL" &&
    payment.transaction_amount === LIFETIME_PRICE_BRL
  ) {
    return { action: "complete", ...base };
  }
  if (
    (payment.status === "pending" || payment.status === "in_process" || payment.status === "authorized") &&
    payment.currency_id === "BRL" &&
    payment.transaction_amount === LIFETIME_PRICE_BRL
  ) {
    return { action: "pending", ...base };
  }
  return { action: "ignore" };
}
