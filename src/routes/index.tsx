import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Landmark,
  LineChart,
  NotebookPen,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { LegalFooter } from "@/components/LegalPage";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Calcula Pronto — Contas da empresa sem contador" },
      {
        name: "description",
        content:
          "Anote entradas e saídas, veja o lucro do mês e saiba quanto vai pagar de DAS. Feito para MEI e Simples Nacional.",
      },
      { property: "og:title", content: "Calcula Pronto — Contas da empresa sem contador" },
      {
        property: "og:description",
        content: "Entradas, saídas, lucro e imposto estimado para MEI e Simples Nacional.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  {
    icon: NotebookPen,
    title: "Anote em segundos",
    text: "Cada venda e cada gasto num toque, direto do celular.",
  },
  {
    icon: LineChart,
    title: "Lucro do mês na hora",
    text: "Veja quanto entrou, quanto saiu e o que realmente sobrou.",
  },
  {
    icon: Landmark,
    title: "Imposto já calculado",
    text: "Estimativa do DAS do MEI ou do Simples, com a conta explicada.",
  },
];

function Landing() {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/painel", replace: true });
    });
  }, [navigate]);

  return (
    <div className="bg-ledger min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <Button asChild variant="ghost">
          <Link to="/auth">Entrar</Link>
        </Button>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20">
        <section className="grid items-center gap-12 pt-6 lg:grid-cols-2 lg:pt-16">
          <div className="animate-rise">
            <span className="inline-flex rounded-full bg-highlight px-3 py-1 text-xs font-bold text-highlight-foreground">
              Para MEI e Simples Nacional
            </span>
            <h1 className="mt-5 font-display text-[2.6rem] font-extrabold leading-[1.02] sm:text-6xl">
              Suas contas prontas, sem precisar de contador.
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              Anote o que entra e o que sai. O Calcula Pronto mostra seu lucro e quanto vai pagar de
              imposto no mês. Teste 7 dias grátis, depois R$ 29,90 uma única vez.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="xl">
                <Link
                  to="/auth"
                  onClick={() => {
                    window.__lovableEvents?.track?.("project.signup_cta_clicked");
                  }}
                >
                  Começar grátis <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="xl" variant="outline">
                <Link to="/auth">Já tenho conta</Link>
              </Button>
            </div>
          </div>

          {/* Product preview */}
          <div className="animate-rise relative mx-auto w-full max-w-sm [animation-delay:120ms]">
            <div className="absolute -inset-6 -z-10 rotate-3 rounded-[2.5rem] bg-accent" />
            <div className="rounded-[2rem] border bg-card p-4 shadow-lift">
              <div className="rounded-3xl bg-ink-gradient p-5 text-ink-foreground">
                <p className="text-xs text-ink-muted">Lucro de novembro</p>
                <p className="num mt-1 font-display text-4xl font-bold">R$ 7.842,30</p>
                <span className="mt-2 inline-flex rounded-full bg-highlight px-2 py-0.5 text-[11px] font-bold text-highlight-foreground">
                  Margem de 41%
                </span>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-ink-foreground/10 p-2.5">
                    <p className="text-[11px] text-ink-muted">Entradas</p>
                    <p className="num font-bold">R$ 19.120,00</p>
                  </div>
                  <div className="rounded-xl bg-ink-foreground/10 p-2.5">
                    <p className="text-[11px] text-ink-muted">Saídas</p>
                    <p className="num font-bold">R$ 11.277,70</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 space-y-1">
                {[
                  { d: "Venda balcão", c: "Vendas", v: "+ R$ 1.250,00", inc: true },
                  { d: "Fornecedor Atacadão", c: "Mercadorias", v: "− R$ 830,40", inc: false },
                  { d: "Pix cliente Marina", c: "Serviços", v: "+ R$ 420,00", inc: true },
                ].map((r) => (
                  <div key={r.d} className="flex items-center gap-3 rounded-xl px-2 py-2">
                    <span
                      className={
                        r.inc
                          ? "grid size-9 place-items-center rounded-xl bg-income-soft text-income"
                          : "grid size-9 place-items-center rounded-xl bg-expense-soft text-expense"
                      }
                    >
                      {r.inc ? (
                        <ArrowDownLeft className="size-4" />
                      ) : (
                        <ArrowUpRight className="size-4" />
                      )}
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-semibold">{r.d}</span>
                      <span className="block text-xs text-muted-foreground">{r.c}</span>
                    </span>
                    <span
                      className={
                        r.inc
                          ? "num text-sm font-bold text-income"
                          : "num text-sm font-bold text-expense"
                      }
                    >
                      {r.v}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-24 grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-3xl border bg-card p-6 shadow-card">
              <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-4 font-display text-xl font-bold">{title}</h2>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </div>
          ))}
        </section>
      </main>

      <LegalFooter />
    </div>
  );
}
