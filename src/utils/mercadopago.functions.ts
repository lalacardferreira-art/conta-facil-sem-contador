import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LIFETIME_PRICE_BRL, LIFETIME_TITLE, type MercadoPagoPaymentLike } from "@/lib/mercadopago";

const PUBLISHED = "https://conta-facil-sem-contador.lovable.app";
const OWN_HOSTS = new Set([
  "conta-facil-sem-contador.lovable.app",
  "calculapronto.com.br",
  "www.calculapronto.com.br",
]);
const PROJECT = "2d2977e3-6ca3-5d7a-9e16-ecf447cac1b4";

function safeOrigin(origin: string): string {
  try {
    const url = new URL(origin);
    return url.protocol === "https:" && OWN_HOSTS.has(url.host) ? url.origin : PUBLISHED;
  } catch {
    return PUBLISHED;
  }
}

export const createMercadoPagoCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { origin: string }) => ({ origin: String(input?.origin ?? "") }))
  .handler(async ({ data, context }) => {
    const { mercadopago } = await import("@/lib/mercadopago.server");
    const origin = safeOrigin(data.origin);
    const isDev = process.env["NODE_ENV"] !== "production";
    const notifyHost = `project--${PROJECT}${isDev ? "-dev" : ""}.lovable.app`;
    const email = typeof context.claims?.["email"] === "string" ? context.claims["email"] : undefined;
    const preference = await mercadopago<{ id: string; init_point: string }>("checkout/preferences", {
      method: "POST",
      body: {
        items: [
          { id: "vitalicio_unico", title: LIFETIME_TITLE, quantity: 1, unit_price: LIFETIME_PRICE_BRL, currency_id: "BRL" },
        ],
        external_reference: context.userId,
        ...(email ? { payer: { email } } : {}),
        notification_url: `https://${notifyHost}/api/public/mercadopago-webhook`,
        back_urls: {
          success: `${origin}/painel?compra=ok`,
          pending: `${origin}/painel?compra=ok`,
          failure: `${origin}/painel`,
        },
        auto_return: "approved",
        statement_descriptor: "CALCULAPRONTO",
      },
    });
    return { url: preference.init_point };
  });

/** Return path: confirms the signed-in user's own payments even if a notification was lost. */
export const confirmMyMercadoPagoPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { mercadopago, applyPayment } = await import("@/lib/mercadopago.server");
    const result = await mercadopago<{ results?: MercadoPagoPaymentLike[] }>(
      `v1/payments/search?external_reference=${encodeURIComponent(context.userId)}&sort=date_created&criteria=desc`,
    );
    let changed = false;
    for (const payment of result.results ?? []) {
      if (payment.external_reference !== context.userId) continue;
      changed = (await applyPayment(payment)) || changed;
    }
    return { changed };
  });
