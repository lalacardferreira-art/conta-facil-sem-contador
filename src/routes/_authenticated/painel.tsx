import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Landmark,
  PiggyBank,
  Sparkles,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { MonthSwitcher } from "@/components/MonthSwitcher";
import { TxRow } from "@/components/TxRow";
import { useTxDialog } from "@/components/tx-dialog-context";
import { Button } from "@/components/ui/button";
import {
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
  monthName,
  monthRange,
  monthSearch,
  monthShort,
  shiftMonth,
} from "@/lib/format";
import { estimateTax } from "@/lib/tax";
import { cn } from "@/lib/utils";

const rangeFor = (k: string) => ({
  from: monthRange(shiftMonth(k, -12)).from,
  to: monthRange(k).to,
});

export const Route = createFileRoute("/_authenticated/painel")({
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
      { title: "Painel — Calcula Pronto" },
      { name: "description", content: "Lucro do mês, entradas, saídas e imposto estimado." },
      { property: "og:title", content: "Painel — Calcula Pronto" },
      { property: "og:description", content: "Acompanhe lucro, entradas, saídas e imposto estimado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Painel,
});

function Painel() {
  const { mes } = Route.useSearch();
  const k = mes ?? currentMonthKey();
  const navigate = useNavigate({ from: Route.fullPath });
  const { openNew, openEdit, openSmart } = useTxDialog();
  const { from, to } = rangeFor(k);
  const { data: txs } = useSuspenseQuery(transactionsQuery(from, to));
  const { data: profile } = useSuspenseQuery(profileQuery());

  const byMonth = totalsByMonth(txs);
  const cur = byMonth.get(k) ?? { income: 0, expense: 0, profit: 0 };
  const tax = estimateTax(toTaxProfile(profile), {
    monthRevenue: cur.income,
    rbt12: rbt12For(byMonth, k),
  });
  const afterTax = cur.profit - tax.das;
  const monthTxs = inMonth(txs, k);
  const margin = cur.income > 0 ? cur.profit / cur.income : 0;

  const chart = Array.from({ length: 6 }, (_, i) => {
    const mk = shiftMonth(k, i - 5);
    const t = byMonth.get(mk);
    return { label: monthShort(mk), entradas: t?.income ?? 0, saidas: t?.expense ?? 0 };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">Olá,</p>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">{profile.company_name}</h1>
        </div>
        <MonthSwitcher value={k} onChange={(v) => navigate({ search: { mes: v } })} />
      </div>

      <section className="flex flex-col gap-4 rounded-3xl border bg-accent/55 p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
            <Sparkles className="size-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold">Conte o que aconteceu</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Escreva em suas palavras. A IA identifica a entrada ou saída e explica o impacto no
              caixa.
            </p>
          </div>
        </div>
        <Button variant="ink" size="lg" className="shrink-0" onClick={openSmart}>
          <Sparkles /> Descrever com IA
        </Button>
      </section>

      {/* Hero */}
      <section className="animate-rise relative overflow-hidden rounded-3xl bg-ink-gradient p-6 text-ink-foreground shadow-lift sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-highlight/15 blur-2xl" />
        <p className="text-sm font-medium text-ink-muted">Lucro de {monthName(k)}</p>
        <p
          className={cn(
            "num mt-1 font-display text-4xl font-bold sm:text-5xl",
            cur.profit < 0 && "text-expense-soft",
          )}
        >
          {formatBRL(cur.profit)}
        </p>
        {cur.income > 0 && (
          <span className="mt-3 inline-flex rounded-full bg-highlight px-2.5 py-1 text-xs font-bold text-highlight-foreground">
            Margem de {Math.round(margin * 100)}%
          </span>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-ink-foreground/10 p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <ArrowDownLeft className="size-3.5" /> Entradas
            </p>
            <p className="num mt-1 text-lg font-bold">{formatBRL(cur.income)}</p>
          </div>
          <div className="rounded-2xl bg-ink-foreground/10 p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <ArrowUpRight className="size-3.5" /> Saídas
            </p>
            <p className="num mt-1 text-lg font-bold">{formatBRL(cur.expense)}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          to="/impostos"
          search={{ mes: k }}
          className="group rounded-3xl border bg-card p-5 shadow-card transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
              <Landmark className="size-5" />
            </span>
            <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Imposto estimado ({tax.kind === "mei" ? "DAS MEI" : "DAS Simples"})
          </p>
          <p className="num font-display text-2xl font-bold">{formatBRL(tax.das)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Vence dia 20 de {monthName(shiftMonth(k, 1))}
          </p>
        </Link>
        <div className="rounded-3xl border bg-card p-5 shadow-card">
          <span className="grid size-10 place-items-center rounded-xl bg-income-soft text-income">
            <PiggyBank className="size-5" />
          </span>
          <p className="mt-4 text-sm text-muted-foreground">Sobra depois do imposto</p>
          <p
            className={cn(
              "num font-display text-2xl font-bold",
              afterTax < 0 ? "text-expense" : "text-foreground",
            )}
          >
            {formatBRL(afterTax)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Lucro menos o imposto estimado</p>
        </div>
      </div>

      <section className="rounded-3xl border bg-card p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Últimos 6 meses</h2>
          <div className="flex gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-income" /> Entradas
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-expense" /> Saídas
            </span>
          </div>
        </div>
        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} barGap={3} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 4" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: "var(--color-muted)" }}
                formatter={(v) => formatBRL(Number(v))}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid var(--color-border)",
                  background: "var(--color-card)",
                  fontSize: 12,
                }}
              />
              <Bar
                dataKey="entradas"
                name="Entradas"
                fill="var(--color-income)"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="saidas"
                name="Saídas"
                fill="var(--color-expense)"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-3xl border bg-card p-3 shadow-card sm:p-4">
        <div className="flex items-center justify-between px-2 pb-2 pt-1">
          <h2 className="font-display text-lg font-bold">Lançamentos do mês</h2>
          {monthTxs.length > 0 && (
            <Link
              to="/lancamentos"
              search={{ mes: k }}
              className="text-sm font-semibold text-primary"
            >
              Ver todos
            </Link>
          )}
        </div>
        {monthTxs.length === 0 ? (
          <div className="bg-ledger rounded-2xl px-4 py-10 text-center">
            <p className="font-display text-lg font-bold">Nada anotado ainda</p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
              Registre o que entrou e o que saiu. Leva menos de 10 segundos.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <Button variant="income" onClick={() => openNew("receita")}>
                <ArrowDownLeft /> Entrada
              </Button>
              <Button variant="expense" onClick={() => openNew("despesa")}>
                <ArrowUpRight /> Saída
              </Button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {monthTxs.slice(0, 6).map((t) => (
              <TxRow key={t.id} tx={t} onClick={() => openEdit(t)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
