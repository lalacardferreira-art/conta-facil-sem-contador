# Purchase, access, and account audit

## What is already correct

- Test catalog contains one active lifetime product and one active BRL 29.90 one-time price, quantity fixed at 1.
- Email/password, Google, and Lovable sign-in are present; profiles are created on signup and isolated per customer.
- Checkout resolves the Paddle price, passes the signed-in user ID, and verifies webhook signatures before writing purchases.
- Lifetime access and the 7-day trial are centralized; there are no subscriptions, billing periods, or renewals to repair.
- Customers can read only their own purchases and transactions; clients cannot directly write purchases.

## Confirmed gaps

1. Refund events do not reach the app webhook, so a refunded purchase remains entitled forever.
2. `has_app_access` ignores the purchase environment. A test purchase can incorrectly satisfy server-side access checks in the published app.
3. Transaction writes rely on that environment-unaware check; entitlement enforcement needs an environment-safe write path.
4. Any Paddle price ID in a completed transaction can unlock lifetime access; it must be restricted to `vitalicio_unico`.
5. A delayed or replayed `transaction.completed` event can overwrite a refunded purchase and restore access.
6. There is no customer account page for sign-in details, password/email changes, access status, or purchase history.
7. Account deletion is not available; existing financial rows also lack cascading ownership links for reliable deletion.
8. `/reset-password` does not verify that the visit came from a recovery link.
9. The live price is not present yet. This is expected before publishing; catalog sync happens on publish and must not be bypassed by creating it manually.

## Implementation

- Add approved-refund handling for both `adjustment.created` and `adjustment.updated`, subscribe both app webhook destinations without removing existing events, and mark only the matching Calcula Pronto transaction as refunded.
- Make completed-purchase writes idempotent without reactivating refunded transactions; validate the expected lifetime price ID.
- Make access checks explicitly test/live aware. Move entitlement-gated transaction writes into authenticated server functions that use the deployment’s payment environment and verify ownership; keep customer reads isolated by RLS.
- Add ownership cascade links for future account deletion, preserving existing orphaned historical rows without deleting them.
- Add an Account page with sign-in email, email/password controls where supported, trial/lifetime status, one-time purchase history, refund policy link, and confirmed self-service deletion.
- Require a genuine recovery-link hash before allowing the recovery page to set a new password.
- Add focused tests for price acceptance, refund revocation, replay behavior, environment-aware access, and recovery validation.

## Preview test plan

1. Create or use a test account and confirm the 7-day trial and isolated company data.
2. Open checkout and use Paddle test card `4242 4242 4242 4242`, CVC `123`, any cardholder name, and any future expiry. Complete payment manually because automation cannot fill the checkout iframe.
3. Confirm `/painel?compra=ok` changes to lifetime access and the Account page shows the completed purchase with no renewal date.
4. Verify a new transaction can be saved after the test purchase, while an expired trial without a purchase cannot write.
5. Refund the test transaction in the payments provider; test refunds are auto-approved periodically. Confirm the purchase changes to refunded and access returns to the paywall.
6. Test declined card `4000 0000 0000 0002`; confirm no purchase or paid access appears.
7. Request a password-reset email and confirm only its recovery link opens the working reset form. Test email/password changes where supported.
8. Use a disposable test account to confirm account deletion signs it out and removes its profile, transactions, and purchases.
9. Publish only after preview checks pass; then confirm the live catalog sync and complete identity verification before attempting a real purchase.
