import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MonthSwitcher } from "@/components/MonthSwitcher";
import {
  byCategory,
  inMonth,
  profileQuery,
  rbt12For,
  toTaxProfile,
  totalsByMonth,
  transactionsQuery,
} from "@/lib/finance";
import {
  currentMonthKey,
  formatBRL,
  formatPct,
  monthLabel,
  monthName,
  monthRange,
  monthSearch,
  parseMonthKey,
  shiftMonth,
} from "@/lib/format";
import { estimateTax } from "@/lib/tax";
import { cn } from "@/lib/utils";

const rangeFor = (k: string) => {
  const { year } = parseMonthKey(k);
  return { from: monthRange(shiftMonth(`${year}-01`, -12)).from, to: monthRange(`${year}-12`).to };
};

export const Route = createFileRoute("/_authenticated/relatorio")({
  validateSearch: monthSearch,
  loaderDeps: ({ search }) => ({ mes: search.mes }),
  loader: ({ context, deps }) => {
    const { from, to } = rangeFor(deps.mes ?? currentMonthKey());
    return Promise.all([
      context.queryClient.ensureQueryData(transactionsQuery(from, to)),
      context.queryClient.ensureQueryData(profileQuery()),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Relatório mensal — Calcula Pronto" },
      { name: "description", content: "Resultado do mês e do ano, com gastos por categoria." },
      { property: "og:title", content: "Relatório mensal — Calcula Pronto" },
      { property: "og:description", content: "Veja o resultado mensal e anual e os gastos por categoria." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Relatorio,
});

function Line({
  label,
  value,
  strong,
  negative,
  indent,
}: {
  label: string;
  value: number;
  strong?: boolean;
  negative?: boolean;
  indent?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-3 py-2",
        strong && "border-t border-dashed pt-3",
        indent && "pl-4 text-sm text-muted-foreground",
      )}
    >
      <span className={cn(strong && "font-semibold")}>{label}</span>
      <span
        className={cn(
          "num whitespace-nowrap",
          strong && "font-display text-lg font-bold",
          negative && !indent && "text-expense",
        )}
      >
        {negative ? "− " : ""}
        {formatBRL(Math.abs(value))}
      </span>
    </div>
  );
}

function Relatorio() {
  const { mes } = Route.useSearch();
  const k = mes ?? currentMonthKey();
  const navigate = useNavigate({ from: Route.fullPath });
  const { from, to } = rangeFor(k);
  const { data: txs } = useSuspenseQuery(transactionsQuery(from, to));
  const { data: profile } = useSuspenseQuery(profileQuery());
  const taxProfile = toTaxProfile(profile);

  const byMonth = totalsByMonth(txs);
  const cur = byMonth.get(k) ?? { income: 0, expense: 0, profit: 0 };
  const tax = estimateTax(taxProfile, { monthRevenue: cur.income, rbt12: rbt12For(byMonth, k) });
  const net = cur.profit - tax.das;
  const monthTxs = inMonth(txs, k);
  const expenses = byCategory(monthTxs, "despesa");
  const incomes = byCategory(monthTxs, "receita");
  const maxExpense = expenses[0]?.total ?? 0;

  const { year } = parseMonthKey(k);
  const yearRows = Array.from({ length: 12 }, (_, i) => {
    const mk = `${year}-${String(i + 1).padStart(2, "0")}`;
    const t = byMonth.get(mk) ?? { income: 0, expense: 0, profit: 0 };
    return { mk, ...t };
  });
  const yearTotal = yearRows.reduce(
    (a, r) => ({ income: a.income + r.income, expense: a.expense + r.expense }),
    { income: 0, expense: 0 },
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Relatório</h1>
        <MonthSwitcher value={k} onChange={(v) => navigate({ search: { mes: v } })} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <section className="rounded-3xl border bg-card p-5 shadow-card lg:col-span-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Resultado de {monthLabel(k)}
          </p>
          <div className="mt-3">
            <Line label="Entradas (receita bruta)" value={cur.income} />
            {incomes.map((c) => (
              <Line key={c.category} label={c.category} value={c.total} indent />
            ))}
            <Line
              label={`Imposto estimado (${tax.kind === "mei" ? "DAS MEI" : "DAS Simples"})`}
              value={tax.das}
              negative
            />
            <Line label="Saídas (despesas)" value={cur.expense} negative />
            {expenses.map((c) => (
              <Line key={c.category} label={c.category} value={c.total} indent />
            ))}
            <Line label="Lucro líquido estimado" value={net} strong negative={net < 0} />
          </div>
          {cur.income > 0 && (
            <p className="mt-3 rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
              De cada R$ 100 que entraram, sobraram{" "}
              <strong className="num">{formatBRL(Math.max(0, (net / cur.income) * 100))}</strong>{" "}
              depois de pagar contas e imposto.
            </p>
          )}
        </section>

        <section className="rounded-3xl border bg-card p-5 shadow-card lg:col-span-2">
          <h2 className="font-display text-lg font-bold">Para onde foi o dinheiro</h2>
          {expenses.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Nenhuma saída anotada em {monthName(k)}.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {expenses.map((c) => (
                <li key={c.category}>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="truncate">{c.category}</span>
                    <span className="num font-semibold">{formatBRL(c.total)}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-expense"
                      style={{ width: `${maxExpense ? (c.total / maxExpense) * 100 : 0}%` }}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatPct(cur.expense ? c.total / cur.expense : 0, 0)} das saídas
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-3xl border bg-card p-3 shadow-card sm:p-5">
        <h2 className="px-2 pb-3 font-display text-lg font-bold sm:px-0">Ano de {year}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-2 py-2 font-semibold">Mês</th>
                <th className="px-2 py-2 text-right font-semibold">Entradas</th>
                <th className="px-2 py-2 text-right font-semibold">Saídas</th>
                <th className="px-2 py-2 text-right font-semibold">Lucro</th>
              </tr>
            </thead>
            <tbody className="num">
              {yearRows.map((r) => (
                <tr
                  key={r.mk}
                  onClick={() => navigate({ search: { mes: r.mk } })}
                  className={cn(
                    "cursor-pointer border-t transition-colors hover:bg-muted",
                    r.mk === k && "bg-accent/60",
                  )}
                >
                  <td className="px-2 py-2.5 capitalize">{monthName(r.mk)}</td>
                  <td className="px-2 py-2.5 text-right">{formatBRL(r.income)}</td>
                  <td className="px-2 py-2.5 text-right">{formatBRL(r.expense)}</td>
                  <td
                    className={cn(
                      "px-2 py-2.5 text-right font-semibold",
                      r.profit < 0 && "text-expense",
                    )}
                  >
                    {formatBRL(r.profit)}
                  </td>
                </tr>
              ))}
              <tr className="border-t-2 border-foreground/20 font-bold">
                <td className="px-2 py-3">Total</td>
                <td className="px-2 py-3 text-right">{formatBRL(yearTotal.income)}</td>
                <td className="px-2 py-3 text-right">{formatBRL(yearTotal.expense)}</td>
                <td className="px-2 py-3 text-right">
                  {formatBRL(yearTotal.income - yearTotal.expense)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
