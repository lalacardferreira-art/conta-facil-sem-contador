import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, CalendarClock, Info, Settings2 } from "lucide-react";
import { MonthSwitcher } from "@/components/MonthSwitcher";
import { Progress } from "@/components/ui/progress";
import {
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
import {
  estimateMei,
  estimateSimples,
  MEI_ACTIVITY_LABEL,
  meiLimitStatus,
  SALARIO_MINIMO,
  SIMPLES_ANNEX_LABEL,
} from "@/lib/tax";
import { cn } from "@/lib/utils";

const rangeFor = (k: string) => ({
  from: monthRange(shiftMonth(k, -12)).from,
  to: monthRange(`${parseMonthKey(k).year}-12`).to,
});

export const Route = createFileRoute("/_authenticated/impostos")({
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
      { title: "Impostos — Calcula Pronto" },
      { name: "description", content: "Estimativa do DAS do MEI ou do Simples Nacional." },
      { property: "og:title", content: "Impostos — Calcula Pronto" },
      { property: "og:description", content: "Estime o DAS do MEI ou do Simples Nacional." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Impostos,
});

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
        {n}
      </span>
      <div className="min-w-0 flex-1 pb-1">
        <p className="font-semibold">{title}</p>
        <div className="mt-0.5 text-sm text-muted-foreground">{children}</div>
      </div>
    </li>
  );
}

function Impostos() {
  const { mes } = Route.useSearch();
  const k = mes ?? currentMonthKey();
  const navigate = useNavigate({ from: Route.fullPath });
  const { from, to } = rangeFor(k);
  const { data: txs } = useSuspenseQuery(transactionsQuery(from, to));
  const { data: profile } = useSuspenseQuery(profileQuery());
  const tp = toTaxProfile(profile);
  const byMonth = totalsByMonth(txs);
  const monthRevenue = byMonth.get(k)?.income ?? 0;
  const { year } = parseMonthKey(k);
  const due = `20 de ${monthLabel(shiftMonth(k, 1))}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Impostos</h1>
          <p className="text-sm text-muted-foreground">
            {tp.regime === "mei" ? "MEI" : "Simples Nacional"} ·{" "}
            <Link to="/empresa" className="font-semibold text-primary">
              alterar
            </Link>
          </p>
        </div>
        <MonthSwitcher value={k} onChange={(v) => navigate({ search: { mes: v } })} />
      </div>

      {tp.regime === "mei" ? (
        <MeiView
          activityLabel={MEI_ACTIVITY_LABEL[tp.meiActivity]}
          estimate={estimateMei(tp.meiActivity, tp.meiDas)}
          yearRevenue={Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`).reduce(
            (s, mk) => s + (byMonth.get(mk)?.income ?? 0),
            0,
          )}
          year={year}
          due={due}
          monthKey={k}
        />
      ) : (
        <SimplesView
          estimate={estimateSimples(tp.simplesAnnex, monthRevenue, rbt12For(byMonth, k))}
          due={due}
          monthKey={k}
        />
      )}

      <p className="flex gap-2 rounded-2xl bg-muted px-4 py-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" />
        Valores estimados para te ajudar a se planejar. A guia oficial é emitida no Portal do
        Simples Nacional (PGMEI para MEI, PGDAS-D para o Simples).
      </p>
    </div>
  );
}

function DueCard({ label, value, due }: { label: string; value: number; due: string }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-ink-gradient p-6 text-ink-foreground shadow-lift sm:p-8">
      <div className="pointer-events-none absolute -right-8 -top-8 size-40 rounded-full bg-highlight/20 blur-2xl" />
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="num mt-1 font-display text-4xl font-bold sm:text-5xl">{formatBRL(value)}</p>
      <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-highlight px-3 py-1 text-xs font-bold text-highlight-foreground">
        <CalendarClock className="size-3.5" /> Pagar até {due}
      </p>
    </section>
  );
}

function MeiView({
  estimate,
  activityLabel,
  yearRevenue,
  year,
  due,
  monthKey,
}: {
  estimate: ReturnType<typeof estimateMei>;
  activityLabel: string;
  yearRevenue: number;
  year: number;
  due: string;
  monthKey: string;
}) {
  const limit = meiLimitStatus(yearRevenue);
  const b = estimate.breakdown;
  return (
    <>
      <DueCard label={`DAS do MEI de ${monthName(monthKey)}`} value={estimate.das} due={due} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-3xl border bg-card p-5 shadow-card">
          <h2 className="font-display text-lg font-bold">Como chegamos nesse valor</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            O DAS do MEI é fixo todo mês, mesmo sem vendas. Atividade: {activityLabel}.
          </p>
          {estimate.customDas ? (
            <p className="mt-4 rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
              Você informou o valor da sua guia: <strong>{formatBRL(estimate.das)}</strong>.
            </p>
          ) : (
            <dl className="num mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt>INSS (5% de {formatBRL(SALARIO_MINIMO)})</dt>
                <dd className="font-semibold">{formatBRL(b.inss)}</dd>
              </div>
              {b.icms > 0 && (
                <div className="flex justify-between">
                  <dt>ICMS (comércio)</dt>
                  <dd className="font-semibold">{formatBRL(b.icms)}</dd>
                </div>
              )}
              {b.iss > 0 && (
                <div className="flex justify-between">
                  <dt>ISS (serviços)</dt>
                  <dd className="font-semibold">{formatBRL(b.iss)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-dashed pt-2 font-bold">
                <dt>Total</dt>
                <dd>{formatBRL(b.total)}</dd>
              </div>
            </dl>
          )}
          <Link
            to="/empresa"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary"
          >
            <Settings2 className="size-4" /> Valor diferente na sua guia? Ajuste aqui
          </Link>
        </section>

        <section className="rounded-3xl border bg-card p-5 shadow-card">
          <h2 className="font-display text-lg font-bold">Limite anual do MEI em {year}</h2>
          <p className="num mt-3 font-display text-2xl font-bold">
            {formatBRL(limit.used)}{" "}
            <span className="text-base font-medium text-muted-foreground">
              de {formatBRL(limit.limit)}
            </span>
          </p>
          <Progress
            value={Math.min(100, limit.pct * 100)}
            className={cn("mt-3 h-3", limit.exceeded && "[&>div]:bg-expense")}
          />
          {limit.exceeded ? (
            <p className="mt-3 flex gap-2 rounded-xl bg-expense-soft px-3 py-2 text-sm text-expense">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              {limit.exceededBeyond20
                ? "Você passou mais de 20% do limite. A empresa deixa de ser MEI desde janeiro e vai pagar impostos do Simples sobre o ano todo. Vale procurar orientação."
                : "Você passou do limite, mas por menos de 20%. Vai pagar um DAS extra sobre o excesso e deixa de ser MEI a partir do ano que vem."}
            </p>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Ainda pode faturar <strong className="num text-foreground">{formatBRL(limit.remaining)}</strong>{" "}
              este ano sem sair do MEI.
              {limit.pct > 0.8 && " Atenção: você já usou mais de 80% do limite."}
            </p>
          )}
        </section>
      </div>
    </>
  );
}

function SimplesView({
  estimate: e,
  due,
  monthKey,
}: {
  estimate: ReturnType<typeof estimateSimples>;
  due: string;
  monthKey: string;
}) {
  return (
    <>
      <DueCard label={`DAS do Simples de ${monthName(monthKey)}`} value={e.das} due={due} />

      {e.overLimit && (
        <p className="flex gap-2 rounded-2xl bg-expense-soft px-4 py-3 text-sm text-expense">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          O faturamento dos últimos 12 meses passou de R$ 4,8 milhões, o teto do Simples Nacional.
        </p>
      )}

      <section className="rounded-3xl border bg-card p-5 shadow-card">
        <h2 className="font-display text-lg font-bold">Passo a passo da conta</h2>
        <p className="mt-1 text-sm text-muted-foreground">{SIMPLES_ANNEX_LABEL[e.annex]}</p>
        <ol className="mt-5 space-y-4">
          <Step n={1} title={`Faturamento dos últimos 12 meses: ${formatBRL(e.rbt12)}`}>
            {e.rbt12Estimated
              ? "Ainda não há histórico de 12 meses, então estimamos com a receita deste mês × 12."
              : "Soma das entradas dos 12 meses anteriores a este."}
          </Step>
          <Step
            n={2}
            title={`Faixa ${e.bracket}: alíquota ${formatPct(e.nominalRate)} e dedução de ${formatBRL(e.deduction)}`}
          >
            A faixa depende do faturamento dos últimos 12 meses.
          </Step>
          <Step n={3} title={`Alíquota efetiva: ${formatPct(e.effectiveRate)}`}>
            ({formatBRL(e.rbt12)} × {formatPct(e.nominalRate)} − {formatBRL(e.deduction)}) ÷{" "}
            {formatBRL(e.rbt12)}
          </Step>
          <Step n={4} title={`Imposto do mês: ${formatBRL(e.das)}`}>
            {formatBRL(e.monthRevenue)} de entradas em {monthName(monthKey)} ×{" "}
            {formatPct(e.effectiveRate)}. Vence em {due}.
          </Step>
        </ol>
      </section>
    </>
  );
}
