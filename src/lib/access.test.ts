import { describe, expect, it } from "vitest";
import { accessState, trialDaysLeft } from "./access";

const created = new Date("2026-11-01T10:00:00Z");

describe("free trial of 7 days", () => {
  it("has 7 days on signup day", () => {
    expect(trialDaysLeft(created, new Date("2026-11-01T10:00:00Z"))).toBe(7);
  });
  it("ends after 7 days", () => {
    expect(trialDaysLeft(created, new Date("2026-11-08T10:00:01Z"))).toBe(0);
    expect(accessState(false, created, new Date("2026-11-09T00:00:00Z"))).toEqual({ kind: "locked" });
  });
});

describe("one-time purchase unlocks forever", () => {
  it("stays paid long after the trial", () => {
    expect(accessState(true, created, new Date("2030-01-01T00:00:00Z"))).toEqual({ kind: "paid" });
  });
});
