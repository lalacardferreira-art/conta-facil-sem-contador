import { describe, expect, it } from "vitest";
import { isRecoveryHash } from "./account";

describe("password recovery links", () => {
  it("accepts a recovery hash", () => {
    expect(isRecoveryHash("#access_token=secret&type=recovery")).toBe(true);
  });

  it("rejects normal sessions and unrelated links", () => {
    expect(isRecoveryHash("")).toBe(false);
    expect(isRecoveryHash("#access_token=secret&type=signup")).toBe(false);
    expect(isRecoveryHash("#type=magiclink")).toBe(false);
  });
});
