import { describe, expect, it } from "vitest";
import { environmentFromClientToken } from "./paddle-environment";

describe("payment environment", () => {
  it("uses test access only with a test client token", () => {
    expect(environmentFromClientToken("test_example")).toBe("sandbox");
  });

  it("defaults to live so test purchases cannot unlock production", () => {
    expect(environmentFromClientToken("live_example")).toBe("live");
    expect(environmentFromClientToken(undefined)).toBe("live");
    expect(environmentFromClientToken("unexpected")).toBe("live");
  });
});
