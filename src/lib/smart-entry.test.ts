import { describe, expect, it } from "vitest";
import {
  parseTransactionSuggestion,
  smartEntryInputSchema,
  transactionSuggestionSchema,
} from "./smart-entry";

const validSuggestion = {
  type: "receita",
  amount: 850,
  description: "Serviço para Maria",
  category: "Serviços",
  occurred_on: "2026-11-21",
  impact: "Essa entrada aumenta o caixa em R$ 850,00.",
};

describe("smart entry validation", () => {
  it("accepts a classified income with its cash explanation", () => {
    expect(transactionSuggestionSchema.parse(validSuggestion)).toEqual(validSuggestion);
  });

  it("keeps amount empty when the text has no explicit value", () => {
    expect(
      transactionSuggestionSchema.parse({ ...validSuggestion, amount: null }).amount,
    ).toBeNull();
  });

  it("rejects a category from the opposite transaction type", () => {
    expect(
      transactionSuggestionSchema.safeParse({ ...validSuggestion, category: "Aluguel" }).success,
    ).toBe(false);
  });

  it("rejects impossible dates and non-positive amounts", () => {
    expect(
      transactionSuggestionSchema.safeParse({ ...validSuggestion, occurred_on: "2026-02-31" })
        .success,
    ).toBe(false);
    expect(transactionSuggestionSchema.safeParse({ ...validSuggestion, amount: 0 }).success).toBe(
      false,
    );
  });

  it("rejects malformed model JSON without throwing", () => {
    expect(parseTransactionSuggestion("not json")).toBeNull();
    expect(parseTransactionSuggestion(JSON.stringify(validSuggestion))).toEqual(validSuggestion);
  });

  it("limits free text to 500 characters", () => {
    expect(
      smartEntryInputSchema.safeParse({ text: "a".repeat(501), today: "2026-11-21" }).success,
    ).toBe(false);
  });
});
