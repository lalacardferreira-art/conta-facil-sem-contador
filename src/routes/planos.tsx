import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Clock } from "lucide-react";
import { Logo } from "@/components/Logo";
import { LegalFooter } from "@/components/LegalPage";
import { Button } from "@/components/ui/button";
import { PRO_FEATURES } from "@/lib/entitlements";
import { BASIC_PRICE_LABEL, PRO_PLANNED_PRICE_LABEL } from "@/lib/plans";

export const Route = createFileRoute("/planos")({
  head: () => ({
    meta: [
      { title: "Planos — Calcula Pronto" },
      {
        name: "description",
        content: "Plano Básico por R$ 29,90 em pagamento único, acesso vitalício. Calcula Pro em planejamento.",
      },
      { property: "og:title", content: "Planos — Calcula Pronto" },
      { property: "og:description", content: "Básico vitalício por R$ 29,90. Calcula Pro em breve." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Plans,
});

const BASIC = [
  "Entradas, saídas e lucro do mês",
  "Relatórios e planilha",
  "Imposto estimado do MEI e do Simples",
  "Lançamento descrito com IA",
  "Pagamento único, sem mensalidade",
];

function Plans() {
  return (
    <div className="bg-ledger min-h-dvh">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Link to="/"><Logo /></Link>
        <Button asChild variant="ghost"><Link to="/auth">Entrar</Link></Button>
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-20">
        <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Planos</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Hoje você compra o Plano Básico uma única vez. O Calcula Pro ainda está em planejamento.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <section className="rounded-3xl border-2 border-primary bg-card p-6 shadow-card">
            <h2 className="font-display text-2xl font-bold">Plano Básico</h2>
            <p className="num mt-2 font-display text-4xl font-extrabold">{BASIC_PRICE_LABEL}</p>
            <p className="text-sm text-muted-foreground">Pagamento único · acesso vitalício · sem teste grátis</p>
            <ul className="mt-5 space-y-2 text-sm">
              {BASIC.map((t) => (
                <li key={t} className="flex items-center gap-2"><CheckCircle2 className="size-4 shrink-0 text-income" /> {t}</li>
              ))}
            </ul>
            <Button asChild size="lg" className="mt-6 w-full"><Link to="/auth">Criar conta e comprar</Link></Button>
          </section>
          <section className="rounded-3xl border bg-card p-6 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold">Calcula Pro</h2>
              <span className="rounded-full bg-highlight px-3 py-1 text-xs font-bold text-highlight-foreground">Em breve</span>
            </div>
            <p className="num mt-2 font-display text-4xl font-extrabold">{PRO_PLANNED_PRICE_LABEL}</p>
            <p className="text-sm text-muted-foreground">Preço planejado, pode mudar. Ainda não está à venda e nada é cobrado.</p>
            <p className="mt-5 text-sm font-semibold">Recursos que estamos planejando:</p>
            <ul className="mt-2 space-y-2 text-sm">
              {PRO_FEATURES.map((f) => (
                <li key={f.id} className="flex gap-2">
                  <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span><b>{f.title}</b> — {f.description}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-muted-foreground">
              Esses recursos ainda não existem. Quem comprou o Plano Básico continua com o acesso vitalício,
              assine ou não o Pro no futuro.
            </p>
          </section>
        </div>
      </main>
      <LegalFooter />
    </div>
  );
}
