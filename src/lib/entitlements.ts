export type PurchaseStatus = "pending" | "completed" | "refunded";
export type SubscriptionStatus = "pending" | "active" | "cancelled" | "expired";

export interface EntitlementInput {
  purchaseStatuses: readonly string[];
  subscription: { status: string; currentPeriodEnd: string | null } | null;
  now: Date;
}

export type ProState = "none" | "pending" | "active" | "cancelled_with_time" | "ended";

export interface Entitlements {
  basic: boolean;
  pro: boolean;
  /** Bought Basic (lifetime): keeps basic access regardless of Pro. */
  lifetimeBuyer: boolean;
  basicPending: boolean;
  proState: ProState;
  proUntil: string | null;
}

function proStateOf(sub: EntitlementInput["subscription"], now: Date): ProState {
  if (!sub) return "none";
  if (sub.status === "pending") return "pending";
  const end = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).getTime() : NaN;
  const hasTime = Number.isFinite(end) && end > now.getTime();
  if (sub.status === "active" && hasTime) return "active";
  if (sub.status === "cancelled" && hasTime) return "cancelled_with_time";
  return "ended";
}

/** Mirrors has_app_access / has_pro_access in SQL. No free trial. */
export function computeEntitlements({ purchaseStatuses, subscription, now }: EntitlementInput): Entitlements {
  const lifetimeBuyer = purchaseStatuses.includes("completed");
  const proState = proStateOf(subscription, now);
  const pro = proState === "active" || proState === "cancelled_with_time";
  return {
    basic: lifetimeBuyer || pro,
    pro,
    lifetimeBuyer,
    basicPending: !lifetimeBuyer && purchaseStatuses.includes("pending"),
    proState,
    proUntil: pro ? (subscription?.currentPeriodEnd ?? null) : null,
  };
}

/** Features. Pro features are planned only: none exist yet, so none are "available". */
export type BasicFeature = "transactions" | "reports" | "taxes" | "smart_entry";
export type ProFeature = "accountant_export" | "multi_company" | "das_reminders" | "cash_forecast";
export type Feature = BasicFeature | ProFeature;

export const PRO_FEATURES: readonly { id: ProFeature; title: string; description: string }[] = [
  { id: "accountant_export", title: "Pacote para contador", description: "Exportar o ano em PDF e planilha organizados." },
  { id: "multi_company", title: "Mais de uma empresa", description: "Separar lançamentos de vários CNPJs na mesma conta." },
  { id: "das_reminders", title: "Lembretes do DAS", description: "Aviso antes do vencimento do imposto do mês." },
  { id: "cash_forecast", title: "Projeção de caixa", description: "Estimativa dos próximos meses com base no histórico." },
];
const PRO_IDS = new Set<string>(PRO_FEATURES.map((f) => f.id));

export function isProFeature(feature: Feature): feature is ProFeature {
  return PRO_IDS.has(feature);
}

export function canUseFeature(ent: Entitlements, feature: Feature): boolean {
  return isProFeature(feature) ? ent.pro : ent.basic;
}

export type AccessState =
  | { kind: "paid"; pro: boolean }
  | { kind: "pending" }
  | { kind: "locked" };

export function accessStateOf(ent: Entitlements): AccessState {
  if (ent.basic) return { kind: "paid", pro: ent.pro };
  return ent.basicPending ? { kind: "pending" } : { kind: "locked" };
}
