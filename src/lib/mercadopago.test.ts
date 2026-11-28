import { describe, expect, it } from "vitest";
import { decidePayment } from "./mercadopago";

const user = "11111111-2222-4333-8444-555555555555";
const paid = { id: 123, status: "approved", currency_id: "BRL", transaction_amount: 29.9, external_reference: user, live_mode: true };

describe("Mercado Pago lifetime access", () => {
  it("grants access for an approved R$ 29,90 payment", () => {
    expect(decidePayment(paid)).toMatchObject({ action: "complete", transactionId: "mp_123", userId: user, environment: "live" });
  });
  it("ignores a payment with a different amount", () => {
    expect(decidePayment({ ...paid, transaction_amount: 1 })).toEqual({ action: "ignore" });
  });
  it("ignores pending payments", () => {
    expect(decidePayment({ ...paid, status: "pending" })).toEqual({ action: "ignore" });
  });
  it("revokes access on refund or chargeback", () => {
    expect(decidePayment({ ...paid, status: "refunded" }).action).toBe("refund");
    expect(decidePayment({ ...paid, status: "charged_back" }).action).toBe("refund");
  });
  it("treats test-credential payments as test mode", () => {
    expect(decidePayment({ ...paid, live_mode: false })).toMatchObject({ environment: "sandbox" });
  });
});
