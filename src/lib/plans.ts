/** Plan catalog. Basic is the only plan sold today; Pro is planned and not charged. */
export const BASIC_PRICE_BRL = 29.9;
export const BASIC_PRICE_LABEL = "R$ 29,90";

/** Planned Pro monthly price. Change here (or via VITE_PRO_MONTHLY_PRICE) — nothing is charged yet. */
export const PRO_PLANNED_MONTHLY_PRICE_BRL = (() => {
  const raw = Number(import.meta.env["VITE_PRO_MONTHLY_PRICE"]);
  return Number.isFinite(raw) && raw > 0 ? raw : 17.9;
})();
export const PRO_PLANNED_PRICE_LABEL = `${PRO_PLANNED_MONTHLY_PRICE_BRL.toLocaleString("pt-BR", {
  style: "currency",
  currency: "BRL",
})}/mês`;
/** Pro checkout stays off until the owner separately approves recurring billing. */
export const PRO_BILLING_ENABLED = false;
