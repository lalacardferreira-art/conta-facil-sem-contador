export const LIFETIME_PRICE_ID = "vitalicio_unico";

export interface PaddleTransactionLike {
  id?: unknown;
  customerId?: unknown;
  customData?: unknown;
  items?: unknown;
}

export interface PurchaseIdentity {
  transactionId: string;
  customerId: string | null;
  userId: string;
  priceId: typeof LIFETIME_PRICE_ID;
}

/** Only the signed-in buyer of the exact lifetime product may receive access. */
export function purchaseIdentityFromTransaction(
  transaction: PaddleTransactionLike,
): PurchaseIdentity | null {
  const customData = transaction.customData as { userId?: unknown } | null | undefined;
  const items = transaction.items as
    | { price?: { importMeta?: { externalId?: unknown } } }[]
    | undefined;
  const priceId = items?.[0]?.price?.importMeta?.externalId;
  if (
    typeof transaction.id !== "string" ||
    typeof customData?.userId !== "string" ||
    priceId !== LIFETIME_PRICE_ID
  ) {
    return null;
  }
  return {
    transactionId: transaction.id,
    customerId: typeof transaction.customerId === "string" ? transaction.customerId : null,
    userId: customData.userId,
    priceId: LIFETIME_PRICE_ID,
  };
}

/** A refunded transaction must never be reactivated by a replayed completion. */
export function canCompletedEventApply(existingStatus: string | null | undefined): boolean {
  return existingStatus !== "refunded";
}

/** Paddle sends auto-approved refunds on creation and reviewed refunds on update. */
export function approvedRefundTransactionId(data: {
  action?: unknown;
  status?: unknown;
  transactionId?: unknown;
}): string | null {
  return data.action === "refund" &&
    data.status === "approved" &&
    typeof data.transactionId === "string"
    ? data.transactionId
    : null;
}
