import { createFileRoute } from "@tanstack/react-router";

// Unsigned trigger only: the payment is always re-read from Mercado Pago.
async function handle(request: Request) {
  const url = new URL(request.url);
  let body: { type?: string; data?: { id?: unknown } } = {};
  if (request.method === "POST") {
    try {
      body = (await request.json()) as typeof body;
    } catch {
      body = {};
    }
  }
  const type = url.searchParams.get("type") ?? body.type;
  const topic = url.searchParams.get("topic");
  const id =
    type === "payment"
      ? url.searchParams.get("data.id") ?? String(body.data?.id ?? "")
      : topic === "payment"
        ? url.searchParams.get("id")
        : null;
  if (!id || !/^\d+$/.test(id)) return new Response("ok");
  try {
    const { confirmPayment } = await import("@/lib/mercadopago.server");
    await confirmPayment(id);
    return new Response("ok");
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    if (message.includes("[404]")) return new Response("ok");
    console.error("Mercado Pago webhook error", message);
    return new Response("error", { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/mercadopago-webhook")({
  server: { handlers: { POST: ({ request }) => handle(request), GET: ({ request }) => handle(request) } },
});
