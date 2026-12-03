<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- Tax rules (MEI DAS, Simples Nacional brackets, MEI annual limit) live only in `src/lib/tax.ts` as pure functions covered by `src/lib/tax.test.ts`; pages must call them, never re-implement the math, so one change fixes every screen.
- Signed-in reads use the browser Supabase client under RLS (`src/lib/finance.ts` query options); transaction writes use authenticated server functions so the server can enforce the deployment's test/live entitlement. All signed-in pages live under `src/routes/_authenticated/` (client-only gate).
- Month navigation uses the `?mes=AAAA-MM` search param (`monthSearch` in `src/lib/format.ts`) so every page is linkable to a specific month.
- Radix `Select` can emit an empty value when its options change; guard `onValueChange` against `""`.
- Entitlements (no free trial; Basic = lifetime purchase, Pro = optional subscription, Basic survives Pro ending) are computed by `src/lib/entitlements.ts` (client UX, tested) mirroring the `has_app_access`/`has_pro_access` SQL functions; every feature server function gates through `src/lib/entitlement-gate.ts`. A Mercado Pago payment is live only if `live_mode` and the seller is not a test user. Pro price lives in `src/lib/plans.ts` and Pro billing stays off until the owner approves it; Mercado Pago Checkout Pro purchases are written only after re-reading the payment server-side (`src/lib/mercadopago.ts` decides, webhook and return-page check both call it), and refunds/chargebacks revoke access without being overwritten by completion replays.
- AI transaction classification runs in an authenticated server function through `@lovable.dev/ai-gateway` and returns a validated draft; only the existing user-reviewed transaction flow may save it, so credentials stay server-side and AI cannot write financial data directly.
- Sales analytics emit `project.*` events and Meta standard events from existing user-action handlers without PII or user IDs; purchase events fire only after paid access is confirmed, so ad reporting does not overcount checkout returns.
