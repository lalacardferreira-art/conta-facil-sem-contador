import { describe, expect, it } from "vitest";
import { accessStateOf, canUseFeature, computeEntitlements } from "./entitlements";

const now = new Date("2026-12-03T12:00:00Z");
const future = "2027-01-03T12:00:00Z";
const past = "2026-11-01T12:00:00Z";
const ent = (purchaseStatuses: string[], subscription: { status: string; currentPeriodEnd: string | null } | null = null) =>
  computeEntitlements({ purchaseStatuses, subscription, now });

describe("no free trial", () => {
  it("a new account without purchase is locked", () => {
    expect(accessStateOf(ent([]))).toEqual({ kind: "locked" });
    expect(canUseFeature(ent([]), "transactions")).toBe(false);
  });
});

describe("Basic lifetime purchase", () => {
  it("an old completed purchase unlocks basic forever", () => {
    expect(accessStateOf(computeEntitlements({ purchaseStatuses: ["completed"], subscription: null, now: new Date("2040-01-01") }))).toEqual({ kind: "paid", pro: false });
  });
  it("does not unlock Pro features", () => {
    expect(canUseFeature(ent(["completed"]), "cash_forecast")).toBe(false);
  });
  it("a refunded purchase locks again", () => {
    expect(accessStateOf(ent(["refunded"]))).toEqual({ kind: "locked" });
  });
});

describe("pending payment", () => {
  it("shows pending and grants nothing", () => {
    const e = ent(["pending"]);
    expect(accessStateOf(e)).toEqual({ kind: "pending" });
    expect(e.basic).toBe(false);
  });
  it("pending Pro subscription grants nothing", () => {
    expect(ent([], { status: "pending", currentPeriodEnd: future }).pro).toBe(false);
  });
});

describe("Pro subscription", () => {
  it("active Pro unlocks Pro and basic features", () => {
    const e = ent([], { status: "active", currentPeriodEnd: future });
    expect(canUseFeature(e, "cash_forecast")).toBe(true);
    expect(canUseFeature(e, "transactions")).toBe(true);
  });
  it("cancelled Pro keeps Pro until the paid period ends", () => {
    expect(ent([], { status: "cancelled", currentPeriodEnd: future }).pro).toBe(true);
    expect(ent([], { status: "cancelled", currentPeriodEnd: past }).pro).toBe(false);
  });
  it("active status with an ended period is expired", () => {
    expect(ent([], { status: "active", currentPeriodEnd: past }).proState).toBe("ended");
  });
  it("Basic buyer keeps basic access after Pro expires or is cancelled", () => {
    for (const sub of [{ status: "expired", currentPeriodEnd: past }, { status: "cancelled", currentPeriodEnd: past }]) {
      const e = ent(["completed"], sub);
      expect(e.pro).toBe(false);
      expect(accessStateOf(e)).toEqual({ kind: "paid", pro: false });
    }
  });
  it("Pro-only user without Basic is locked after expiry", () => {
    expect(accessStateOf(ent([], { status: "expired", currentPeriodEnd: past }))).toEqual({ kind: "locked" });
  });
});
