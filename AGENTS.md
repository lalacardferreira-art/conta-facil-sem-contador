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
- Signed-in data is read/written from the browser Supabase client under RLS (`src/lib/finance.ts` query options); all signed-in pages live under `src/routes/_authenticated/` (client-only gate) so no server function is needed for per-user CRUD.
- Month navigation uses the `?mes=AAAA-MM` search param (`monthSearch` in `src/lib/format.ts`) so every page is linkable to a specific month.
- Radix `Select` can emit an empty value when its options change; guard `onValueChange` against `""`.
- Paid access (7-day trial, one-time lifetime purchase) is decided only by `src/lib/access.ts` (client UX) and the `has_app_access` SQL function (RLS on transaction writes); purchases are written only by the signed webhook at `src/routes/api/public/payments/webhook.ts`, so no client can grant itself access.
- AI transaction classification runs in an authenticated server function through `@lovable.dev/ai-gateway` and returns a validated draft; only the existing user-reviewed browser transaction flow may save it, so credentials stay server-side and AI cannot write financial data directly.
- Sales analytics emit `project.*` events and Meta standard events from existing user-action handlers without PII or user IDs; purchase events fire only after paid access is confirmed, so ad reporting does not overcount checkout returns.
