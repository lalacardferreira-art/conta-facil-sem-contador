// Tax estimation rules for MEI and Simples Nacional (Brazil).
// These are estimates to guide the owner, not an official calculation.

export type Regime = "mei" | "simples";
export type MeiActivity = "comercio" | "servicos" | "ambos";
export type SimplesAnnex = "I" | "II" | "III" | "V";

export interface SimplesBracket {
  upTo: number;
  rate: number;
  deduction: number;
}

const BRACKET_LIMITS = [180_000, 360_000, 720_000, 1_800_000, 3_600_000, 4_800_000];

function table(rows: Array<[number, number]>): SimplesBracket[] {
  return rows.map(([rate, deduction], i) => ({
    upTo: BRACKET_LIMITS[i] ?? Number.POSITIVE_INFINITY,
    rate,
    deduction,
  }));
}

/** Tabelas da LC 123/2006 (alíquota nominal e parcela a deduzir por faixa de RBT12). */
export const SIMPLES_TABLES: Record<SimplesAnnex, SimplesBracket[]> = {
  I: table([
    [0.04, 0],
    [0.073, 5_940],
    [0.095, 13_860],
    [0.107, 22_500],
    [0.143, 87_300],
    [0.19, 378_000],
  ]),
  II: table([
    [0.045, 0],
    [0.078, 5_940],
    [0.1, 13_860],
    [0.112, 22_500],
    [0.147, 85_500],
    [0.3, 720_000],
  ]),
  III: table([
    [0.06, 0],
    [0.112, 9_360],
    [0.135, 17_640],
    [0.16, 35_640],
    [0.21, 125_640],
    [0.33, 648_000],
  ]),
  V: table([
    [0.155, 0],
    [0.18, 4_500],
    [0.195, 9_900],
    [0.205, 17_100],
    [0.23, 62_100],
    [0.305, 540_000],
  ]),
};

export const SIMPLES_ANNEX_LABEL: Record<SimplesAnnex, string> = {
  I: "Anexo I — Comércio",
  II: "Anexo II — Indústria",
  III: "Anexo III — Serviços em geral",
  V: "Anexo V — Serviços intelectuais",
};

export const SIMPLES_LIMIT = 4_800_000;

/** Salário mínimo usado na conta do DAS do MEI (pode ser ajustado pelo usuário). */
export const SALARIO_MINIMO = 1_621;
export const MEI_INSS_RATE = 0.05;
export const MEI_ICMS = 1;
export const MEI_ISS = 5;
export const MEI_ANNUAL_LIMIT = 81_000;

export const MEI_ACTIVITY_LABEL: Record<MeiActivity, string> = {
  comercio: "Comércio ou indústria",
  servicos: "Prestação de serviços",
  ambos: "Comércio e serviços",
};

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export interface SimplesEstimate {
  kind: "simples";
  annex: SimplesAnnex;
  monthRevenue: number;
  rbt12: number;
  rbt12Estimated: boolean;
  bracket: number;
  nominalRate: number;
  deduction: number;
  effectiveRate: number;
  das: number;
  overLimit: boolean;
}

/**
 * DAS do Simples: alíquota efetiva = (RBT12 × alíquota nominal − parcela a deduzir) ÷ RBT12.
 * Sem histórico de 12 meses (RBT12 = 0), usa a receita do mês × 12 como estimativa.
 */
export function estimateSimples(
  annex: SimplesAnnex,
  monthRevenue: number,
  rbt12: number,
): SimplesEstimate {
  const rbt12Estimated = rbt12 <= 0;
  const base = rbt12Estimated ? monthRevenue * 12 : rbt12;
  const brackets = SIMPLES_TABLES[annex];
  let index = brackets.findIndex((b) => base <= b.upTo);
  if (index === -1) index = brackets.length - 1;
  const b = brackets[index] ?? { upTo: 0, rate: 0, deduction: 0 };
  const effectiveRate = base > 0 ? (base * b.rate - b.deduction) / base : b.rate;
  return {
    kind: "simples",
    annex,
    monthRevenue,
    rbt12: base,
    rbt12Estimated,
    bracket: index + 1,
    nominalRate: b.rate,
    deduction: b.deduction,
    effectiveRate,
    das: round2(Math.max(0, monthRevenue) * effectiveRate),
    overLimit: base > SIMPLES_LIMIT,
  };
}

export interface MeiDasBreakdown {
  inss: number;
  icms: number;
  iss: number;
  total: number;
}

/** DAS do MEI: 5% do salário mínimo (INSS) + R$ 1 de ICMS (comércio) e/ou R$ 5 de ISS (serviços). */
export function meiDasBreakdown(activity: MeiActivity, salarioMinimo = SALARIO_MINIMO): MeiDasBreakdown {
  const inss = round2(salarioMinimo * MEI_INSS_RATE);
  const icms = activity === "servicos" ? 0 : MEI_ICMS;
  const iss = activity === "comercio" ? 0 : MEI_ISS;
  return { inss, icms, iss, total: round2(inss + icms + iss) };
}

export interface MeiEstimate {
  kind: "mei";
  activity: MeiActivity;
  das: number;
  breakdown: MeiDasBreakdown;
  customDas: boolean;
}

export function estimateMei(activity: MeiActivity, customDas: number | null): MeiEstimate {
  const breakdown = meiDasBreakdown(activity);
  const useCustom = customDas != null && customDas > 0;
  return {
    kind: "mei",
    activity,
    das: useCustom ? round2(customDas) : breakdown.total,
    breakdown,
    customDas: useCustom,
  };
}

export interface MeiLimitStatus {
  used: number;
  limit: number;
  remaining: number;
  pct: number;
  exceeded: boolean;
  /** Passou mais de 20% do limite: desenquadramento retroativo ao início do ano. */
  exceededBeyond20: boolean;
}

export function meiLimitStatus(yearRevenue: number, limit = MEI_ANNUAL_LIMIT): MeiLimitStatus {
  return {
    used: yearRevenue,
    limit,
    remaining: Math.max(0, limit - yearRevenue),
    pct: limit > 0 ? yearRevenue / limit : 0,
    exceeded: yearRevenue > limit,
    exceededBeyond20: yearRevenue > limit * 1.2,
  };
}

export interface TaxProfile {
  regime: Regime;
  meiActivity: MeiActivity;
  simplesAnnex: SimplesAnnex;
  meiDas: number | null;
}

export type TaxEstimate = MeiEstimate | SimplesEstimate;

export function estimateTax(
  profile: TaxProfile,
  input: { monthRevenue: number; rbt12: number },
): TaxEstimate {
  return profile.regime === "mei"
    ? estimateMei(profile.meiActivity, profile.meiDas)
    : estimateSimples(profile.simplesAnnex, input.monthRevenue, input.rbt12);
}
