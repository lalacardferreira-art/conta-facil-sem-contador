import { describe, expect, it } from "vitest";
import {
  approvedRefundTransactionId,
  canCompletedEventApply,
  LIFETIME_PRICE_ID,
  purchaseIdentityFromTransaction,
} from "./purchase";

const transaction = {
  id: "txn_test",
  customerId: "ctm_test",
  customData: { userId: "user_test" },
  items: [{ price: { importMeta: { externalId: LIFETIME_PRICE_ID } } }],
};

describe("lifetime purchase entitlement", () => {
  it("accepts only the exact lifetime price with a signed-in user", () => {
    expect(purchaseIdentityFromTransaction(transaction)).toEqual({
      transactionId: "txn_test",
      customerId: "ctm_test",
      userId: "user_test",
      priceId: LIFETIME_PRICE_ID,
    });
    expect(
      purchaseIdentityFromTransaction({
        ...transaction,
        items: [{ price: { importMeta: { externalId: "another_price" } } }],
      }),
    ).toBeNull();
    expect(
      purchaseIdentityFromTransaction({ ...transaction, customData: { userId: null } }),
    ).toBeNull();
  });

  it("does not let a replayed completion reactivate a refund", () => {
    expect(canCompletedEventApply("completed")).toBe(true);
    expect(canCompletedEventApply(undefined)).toBe(true);
    expect(canCompletedEventApply("refunded")).toBe(false);
  });
});

describe("approved refunds", () => {
  it("revokes for both approved refund event payloads", () => {
    expect(
      approvedRefundTransactionId({ action: "refund", status: "approved", transactionId: "txn_test" }),
    ).toBe("txn_test");
  });

  it("ignores pending, rejected, and non-refund adjustments", () => {
    expect(
      approvedRefundTransactionId({ action: "refund", status: "pending_approval", transactionId: "txn_test" }),
    ).toBeNull();
    expect(
      approvedRefundTransactionId({ action: "refund", status: "rejected", transactionId: "txn_test" }),
    ).toBeNull();
    expect(
      approvedRefundTransactionId({ action: "credit", status: "approved", transactionId: "txn_test" }),
    ).toBeNull();
  });
});
