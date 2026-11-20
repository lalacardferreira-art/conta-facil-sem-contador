import { describe, expect, it } from "vitest";
import { monthRange, parseBRL, shiftMonth } from "./format";

describe("parseBRL", () => {
  it("reads Brazilian formatted values", () => {
    expect(parseBRL("1.234,56")).toBe(1234.56);
    expect(parseBRL("R$ 89,9")).toBe(89.9);
    expect(parseBRL("250")).toBe(250);
    expect(parseBRL("12.5")).toBe(12.5);
  });

  it("rejects text that is not a number", () => {
    expect(parseBRL("abc")).toBeNull();
    expect(parseBRL("")).toBeNull();
  });
});

describe("months", () => {
  it("shifts across years and knows month lengths", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-11", -12)).toBe("2025-11");
    expect(monthRange("2028-02")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
});
