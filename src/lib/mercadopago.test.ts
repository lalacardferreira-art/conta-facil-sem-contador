import { describe, expect, it } from "vitest";
import { decidePayment } from "./mercadopago";

const user = "11111111-2222-4333-8444-555555555555";
const paid = { id: 123, status: "approved", currency_id: "BRL", transaction_amount: 29.9, external_reference: user, live_mode: true };
const real = { sellerIsTestUser: false };

describe("Mercado Pago lifetime access", () => {
  it("grants access for an approved R$ 29,90 payment", () => {
    expect(decidePayment(paid, real)).toMatchObject({ action: "complete", transactionId: "mp_123", userId: user, environment: "live" });
  });
  it("ignores a payment with a different amount", () => {
    expect(decidePayment({ ...paid, transaction_amount: 1 }, real)).toEqual({ action: "ignore" });
  });
  it("records pending/in-process payments as pending, never complete", () => {
    expect(decidePayment({ ...paid, status: "pending" }, real).action).toBe("pending");
    expect(decidePayment({ ...paid, status: "in_process" }, real).action).toBe("pending");
  });
  it("ignores rejected and cancelled payments", () => {
    expect(decidePayment({ ...paid, status: "rejected" }, real)).toEqual({ action: "ignore" });
    expect(decidePayment({ ...paid, status: "cancelled" }, real)).toEqual({ action: "ignore" });
  });
  it("revokes access on refund or chargeback", () => {
    expect(decidePayment({ ...paid, status: "refunded" }, real).action).toBe("refund");
    expect(decidePayment({ ...paid, status: "charged_back" }, real).action).toBe("refund");
  });
  it("treats test-credential payments as test mode", () => {
    expect(decidePayment({ ...paid, live_mode: false }, real)).toMatchObject({ environment: "sandbox" });
  });
  it("a test seller account never produces a live purchase, even if live_mode is true", () => {
    expect(decidePayment(paid, { sellerIsTestUser: true })).toMatchObject({ environment: "sandbox" });
  });
});
