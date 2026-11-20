import { describe, expect, it } from "vitest";
import { estimateSimples, estimateMei, meiDasBreakdown, meiLimitStatus } from "./tax";

describe("Simples Nacional", () => {
  it("first bracket of Anexo III charges 6% of the month revenue", () => {
    const r = estimateSimples("III", 10_000, 120_000);
    expect(r.effectiveRate).toBeCloseTo(0.06, 6);
    expect(r.das).toBe(600);
  });

  it("Anexo I with RBT12 of 300 mil uses the 2nd bracket effective rate of 5,32%", () => {
    const r = estimateSimples("I", 20_000, 300_000);
    expect(r.bracket).toBe(2);
    expect(r.effectiveRate).toBeCloseTo(0.0532, 6);
    expect(r.das).toBe(1_064);
  });

  it("Anexo III with RBT12 of 500 mil gives effective rate 9,972%", () => {
    const r = estimateSimples("III", 40_000, 500_000);
    expect(r.bracket).toBe(3);
    expect(r.effectiveRate).toBeCloseTo(0.09972, 6);
    expect(r.das).toBe(3_988.8);
  });

  it("without 12-month history, estimates RBT12 as month revenue x 12", () => {
    const r = estimateSimples("I", 8_000, 0);
    expect(r.rbt12Estimated).toBe(true);
    expect(r.rbt12).toBe(96_000);
    expect(r.das).toBe(320);
  });

  it("flags revenue above the R$ 4,8 milhões Simples limit", () => {
    expect(estimateSimples("I", 500_000, 5_000_000).overLimit).toBe(true);
  });
});

describe("MEI", () => {
  it("DAS is 5% of the minimum wage plus R$ 5 ISS for services", () => {
    expect(meiDasBreakdown("servicos")).toEqual({ inss: 81.05, icms: 0, iss: 5, total: 86.05 });
  });

  it("DAS adds R$ 1 ICMS for commerce and R$ 6 for both", () => {
    expect(meiDasBreakdown("comercio").total).toBe(82.05);
    expect(meiDasBreakdown("ambos").total).toBe(87.05);
  });

  it("uses the owner's own DAS value when informed", () => {
    expect(estimateMei("servicos", 90.5).das).toBe(90.5);
    expect(estimateMei("servicos", null).das).toBe(86.05);
  });

  it("annual limit is R$ 81 mil and flags going over by more than 20%", () => {
    const within = meiLimitStatus(60_000);
    expect(within.remaining).toBe(21_000);
    expect(within.exceeded).toBe(false);
    const over = meiLimitStatus(85_000);
    expect(over.exceeded).toBe(true);
    expect(over.exceededBeyond20).toBe(false);
    expect(meiLimitStatus(97_201).exceededBeyond20).toBe(true);
  });
});
