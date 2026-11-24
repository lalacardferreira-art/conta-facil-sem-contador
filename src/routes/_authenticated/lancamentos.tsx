import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Download, Search } from "lucide-react";
import { MonthSwitcher } from "@/components/MonthSwitcher";
import { TxRow } from "@/components/TxRow";
import { useTxDialog } from "@/components/tx-dialog-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { totalsOf, transactionsQuery, type Transaction } from "@/lib/finance";
import {
  currentMonthKey,
  formatBRL,
  formatDateLong,
  monthRange,
  monthSearch,
} from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/lancamentos")({
  validateSearch: monthSearch,
  loaderDeps: ({ search }) => ({ mes: search.mes }),
  loader: ({ context, deps }) => {
    const { from, to } = monthRange(deps.mes ?? currentMonthKey());
    return context.queryClient.ensureQueryData(transactionsQuery(from, to));
  },
  head: () => ({
    meta: [
      { title: "Lançamentos — Calcula Pronto" },
      { name: "description", content: "Todas as entradas e saídas da sua empresa." },
      { property: "og:title", content: "Lançamentos — Calcula Pronto" },
      { property: "og:description", content: "Consulte e exporte as entradas e saídas da sua empresa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Lancamentos,
});

type Filter = "todos" | "receita" | "despesa";

function toCsv(rows: Transaction[]) {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const lines = [
    "Data;Tipo;Descrição;Categoria;Valor",
    ...rows.map((t) =>
      [
        t.occurred_on,
        t.type === "receita" ? "Entrada" : "Saída",
        esc(t.description),
        esc(t.category),
        Number(t.amount).toFixed(2).replace(".", ","),
      ].join(";"),
    ),
  ];
  return "\uFEFF" + lines.join("\n");
}

function Lancamentos() {
  const { mes } = Route.useSearch();
  const k = mes ?? currentMonthKey();
  const navigate = useNavigate({ from: Route.fullPath });
  const { openEdit, openNew } = useTxDialog();
  const { from, to } = monthRange(k);
  const { data: txs } = useSuspenseQuery(transactionsQuery(from, to));
  const [filter, setFilter] = useState<Filter>("todos");
  const [q, setQ] = useState("");

  const totals = totalsOf(txs);
  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return txs.filter(
      (t) =>
        (filter === "todos" || t.type === filter) &&
        (!term ||
          t.description.toLowerCase().includes(term) ||
          t.category.toLowerCase().includes(term)),
    );
  }, [txs, filter, q]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of visible) map.set(t.occurred_on, [...(map.get(t.occurred_on) ?? []), t]);
    return [...map.entries()];
  }, [visible]);

  const exportCsv = () => {
    const blob = new Blob([toCsv(txs)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lancamentos-${k}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const FILTERS: { id: Filter; label: string }[] = [
    { id: "todos", label: "Todos" },
    { id: "receita", label: "Entradas" },
    { id: "despesa", label: "Saídas" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Lançamentos</h1>
        <MonthSwitcher value={k} onChange={(v) => navigate({ search: { mes: v } })} />
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Entradas", value: totals.income, cls: "text-income" },
          { label: "Saídas", value: totals.expense, cls: "text-expense" },
          { label: "Lucro", value: totals.profit, cls: totals.profit < 0 ? "text-expense" : "" },
        ].map((c) => (
          <div key={c.label} className="rounded-2xl border bg-card p-3 shadow-card sm:p-4">
            <p className="text-xs text-muted-foreground">{c.label}</p>
            <p className={cn("num mt-0.5 truncate text-sm font-bold sm:text-lg", c.cls)}>
              {formatBRL(c.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-full border bg-card p-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                filter === f.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar descrição ou categoria"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-10 rounded-full bg-card pl-9"
          />
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={txs.length === 0}>
          <Download /> Planilha
        </Button>
      </div>

      {groups.length === 0 ? (
        <div className="bg-ledger rounded-3xl border bg-card px-4 py-14 text-center shadow-card">
          <p className="font-display text-lg font-bold">
            {txs.length === 0 ? "Nenhum lançamento neste mês" : "Nada encontrado"}
          </p>
          {txs.length === 0 && (
            <Button className="mt-4" onClick={() => openNew()}>
              Anotar o primeiro
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map(([day, items]) => (
            <section key={day} className="rounded-3xl border bg-card p-2 shadow-card sm:p-3">
              <h2 className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground first-letter:uppercase">
                {formatDateLong(day)}
              </h2>
              <div className="divide-y divide-border/60">
                {items.map((t) => (
                  <TxRow key={t.id} tx={t} showDate={false} onClick={() => openEdit(t)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
