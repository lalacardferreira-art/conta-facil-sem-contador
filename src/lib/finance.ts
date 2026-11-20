import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { MeiActivity, Regime, SimplesAnnex, TaxProfile } from "./tax";
import { shiftMonth } from "./format";

export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type TxType = "receita" | "despesa";

export const INCOME_CATEGORIES = ["Vendas", "Serviços", "Outras receitas"] as const;
export const EXPENSE_CATEGORIES = [
  "Mercadorias e fornecedores",
  "Aluguel",
  "Salários e pró-labore",
  "Impostos e taxas",
  "Contas (luz, água, internet)",
  "Marketing",
  "Transporte",
  "Material e equipamentos",
  "Tarifas bancárias",
  "Outros",
] as const;

export const categoriesFor = (type: TxType): readonly string[] =>
  type === "receita" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

const PAGE = 1000;

async function fetchTransactions(from: string, to: string): Promise<Transaction[]> {
  let all: Transaction[] = [];
  for (let page = 0; ; page++) {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .gte("occurred_on", from)
      .lte("occurred_on", to)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .range(page * PAGE, page * PAGE + PAGE - 1);
    if (error) throw error;
    all = all.concat(data);
    if (data.length < PAGE) break;
  }
  return all;
}

export const transactionsQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: ["transactions", from, to],
    queryFn: () => fetchTransactions(from, to),
  });

export const profileQuery = () =>
  queryOptions({
    queryKey: ["profile"],
    queryFn: async (): Promise<Profile> => {
      const { data: auth } = await supabase.auth.getUser();
      const user = auth.user;
      if (!user) throw new Error("Sessão expirada. Entre novamente.");
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      if (data) return data;
      const { data: created, error: insertError } = await supabase
        .from("profiles")
        .insert({ id: user.id })
        .select("*")
        .single();
      if (insertError) throw insertError;
      return created;
    },
  });

export function toTaxProfile(p: Profile): TaxProfile {
  return {
    regime: (p.regime === "simples" ? "simples" : "mei") as Regime,
    meiActivity: (["comercio", "servicos", "ambos"].includes(p.mei_activity)
      ? p.mei_activity
      : "servicos") as MeiActivity,
    simplesAnnex: (["I", "II", "III", "V"].includes(p.simples_annex)
      ? p.simples_annex
      : "III") as SimplesAnnex,
    meiDas: p.mei_das == null ? null : Number(p.mei_das),
  };
}

export interface Totals {
  income: number;
  expense: number;
  profit: number;
}

export function totalsOf(txs: Transaction[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (t.type === "receita") income += Number(t.amount);
    else expense += Number(t.amount);
  }
  return { income, expense, profit: income - expense };
}

export function inMonth(txs: Transaction[], monthKey: string) {
  return txs.filter((t) => t.occurred_on.startsWith(monthKey));
}

export function totalsByMonth(txs: Transaction[]): Map<string, Totals> {
  const map = new Map<string, Totals>();
  for (const t of txs) {
    const k = t.occurred_on.slice(0, 7);
    const cur = map.get(k) ?? { income: 0, expense: 0, profit: 0 };
    if (t.type === "receita") cur.income += Number(t.amount);
    else cur.expense += Number(t.amount);
    cur.profit = cur.income - cur.expense;
    map.set(k, cur);
  }
  return map;
}

/** Receita bruta dos 12 meses anteriores ao mês (RBT12). */
export function rbt12For(byMonth: Map<string, Totals>, monthKey: string) {
  let sum = 0;
  for (let i = 1; i <= 12; i++) sum += byMonth.get(shiftMonth(monthKey, -i))?.income ?? 0;
  return sum;
}

export function byCategory(txs: Transaction[], type: TxType) {
  const map = new Map<string, number>();
  for (const t of txs) {
    if (t.type !== type) continue;
    map.set(t.category, (map.get(t.category) ?? 0) + Number(t.amount));
  }
  return [...map.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}
