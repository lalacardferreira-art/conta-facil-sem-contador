const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const formatBRL = (n: number) => brl.format(n);

export const formatPct = (n: number, digits = 2) =>
  `${(n * 100).toFixed(digits).replace(".", ",")}%`;

/** Aceita "1.234,56", "1234,56", "1234.56" ou "R$ 1.234,56". */
export function parseBRL(input: string): number | null {
  const s = input.replace(/R\$/gi, "").replace(/\s/g, "");
  if (!s) return null;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const n = Number(normalized);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

export const formatAmountInput = (n: number) => n.toFixed(2).replace(".", ",");

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export function monthKeyFromDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const currentMonthKey = () => monthKeyFromDate(new Date());

export function isMonthKey(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

export function parseMonthKey(k: string) {
  const [y, m] = k.split("-").map(Number);
  return { year: y ?? 1970, month: m ?? 1 };
}

export function shiftMonth(k: string, delta: number): string {
  const { year, month } = parseMonthKey(k);
  return monthKeyFromDate(new Date(year, month - 1 + delta, 1));
}

export function monthRange(k: string) {
  const { year, month } = parseMonthKey(k);
  const last = new Date(year, month, 0).getDate();
  return { from: `${k}-01`, to: `${k}-${String(last).padStart(2, "0")}` };
}

export function monthName(k: string) {
  return MONTHS[parseMonthKey(k).month - 1] ?? "";
}

export function monthLabel(k: string) {
  return `${monthName(k)} de ${parseMonthKey(k).year}`;
}

export function monthShort(k: string) {
  return monthName(k).slice(0, 3);
}

export function todayISO() {
  const d = new Date();
  return `${monthKeyFromDate(d)}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatDayLabel(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${d ?? ""} ${(MONTHS[(m ?? 1) - 1] ?? "").slice(0, 3)}`;
}

export function formatDateLong(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  const weekday = date.toLocaleDateString("pt-BR", { weekday: "long" });
  return `${weekday}, ${d} de ${MONTHS[(m ?? 1) - 1] ?? ""}`;
}

/** Search param `?mes=AAAA-MM` usado nas páginas do app. */
export function monthSearch(s: Record<string, unknown>): { mes?: string } {
  const m = s["mes"];
  return isMonthKey(m) ? { mes: m } : {};
}
