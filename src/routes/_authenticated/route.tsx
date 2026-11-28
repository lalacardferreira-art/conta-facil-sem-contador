import { useCallback, useMemo, useState } from "react";
import { createFileRoute, Link, Outlet, redirect, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { CheckCircle2, Lock } from "lucide-react";
import { BuyButton } from "@/components/BuyButton";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { accessQuery, PRICE_LABEL } from "@/lib/access";
import { getPaddleEnvironment } from "@/lib/paddle-environment";
import { confirmMyMercadoPagoPayment } from "@/utils/mercadopago.functions";
import {
  ArrowLeftRight,
  Building2,
  FileBarChart,
  Landmark,
  LayoutDashboard,
  LogOut,
  Plus,
  Sparkles,
  UserRound,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Logo, LogoMark } from "@/components/Logo";
import { SmartTransactionDialog } from "@/components/SmartTransactionDialog";
import { TransactionDialog } from "@/components/TransactionDialog";
import { TxDialogContext, type TxDialogApi } from "@/components/tx-dialog-context";
import { Button } from "@/components/ui/button";
import type { Transaction, TxType } from "@/lib/finance";
import type { TransactionSuggestion } from "@/lib/smart-entry";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  pendingComponent: () => (
    <div className="grid min-h-dvh place-items-center">
      <LogoMark className="size-10 animate-pulse" />
    </div>
  ),
  component: AppShell,
});

const NAV = [
  { to: "/painel", label: "Painel", icon: LayoutDashboard },
  { to: "/lancamentos", label: "Lançamentos", icon: ArrowLeftRight },
  { to: "/relatorio", label: "Relatório", icon: FileBarChart },
  { to: "/impostos", label: "Impostos", icon: Landmark },
  { to: "/empresa", label: "Empresa", icon: Building2 },
  { to: "/conta", label: "Conta", icon: UserRound },
] as const;

function Paywall({ userId, email }: { userId: string; email?: string | undefined }) {
  return (
    <div className="mx-auto max-w-md py-10 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <Lock className="size-6" />
      </span>
      <h1 className="mt-5 font-display text-3xl font-extrabold">Seu teste grátis acabou</h1>
      <p className="mt-3 text-muted-foreground">
        Pague {PRICE_LABEL} uma única vez e use o Calcula Pronto para sempre. Seus lançamentos
        continuam guardados.
      </p>
      <ul className="mx-auto mt-6 max-w-xs space-y-2 text-left text-sm">
        {[
          "Entradas, saídas e lucro do mês",
          "Relatórios e planilha",
          "Imposto do MEI e do Simples",
          "Sem mensalidade",
        ].map((t) => (
          <li key={t} className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-income" /> {t}
          </li>
        ))}
      </ul>
      <BuyButton
        userId={userId}
        email={email}
        trackingSource="paywall"
        size="xl"
        className="mt-8 w-full"
      />
      <p className="mt-4 text-xs text-muted-foreground">
        Garantia de 30 dias.{" "}
        <Link to="/reembolso" className="underline">
          Política de reembolso
        </Link>
      </p>
      <Link to="/conta" className="mt-5 inline-block text-sm font-semibold text-primary underline">
        Conta, compras e exclusão de dados
      </Link>
    </div>
  );
}

function AppShell() {
  const { user } = Route.useRouteContext();
  const { pathname } = useLocation();
  const isAccountPage = pathname === "/conta";
  const access = useQuery({
    ...accessQuery(user.id),
    refetchInterval: (q) =>
      typeof window !== "undefined" &&
      window.location.search.includes("compra=ok") &&
      q.state.data?.kind !== "paid"
        ? 3000
        : false,
  });
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!window.location.search.includes("compra=ok")) return;
    let tries = 0;
    const check = () =>
      confirmMyMercadoPagoPayment()
        .then(() => queryClient.invalidateQueries({ queryKey: ["access", user.id] }))
        .catch((e) => console.error(e));
    void check();
    const timer = window.setInterval(() => {
      tries += 1;
      if (tries > 20) window.clearInterval(timer);
      else void check();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [queryClient, user.id]);
  useEffect(() => {
    if (access.data?.kind === "paid" && window.location.search.includes("compra=ok")) {
      toast.success("Pagamento confirmado! Acesso liberado para sempre.");
      const key = `calcula-pronto:purchase-tracked:${user.id}`;
      let alreadyTracked = false;
      try {
        alreadyTracked = Boolean(window.sessionStorage.getItem(key));
        if (!alreadyTracked) window.sessionStorage.setItem(key, "confirmed");
      } catch {
        // Storage can be unavailable under stricter privacy settings.
      }
      if (!alreadyTracked) {
        window.__lovableEvents?.track?.("project.purchase_confirmed", {
          environment: getPaddleEnvironment(),
          value: 29.9,
          currency: "BRL",
        });
        window.fbq?.("track", "Purchase", { value: 29.9, currency: "BRL" });
      }
    }

    if (access.data?.kind === "locked") {
      const key = `calcula-pronto:paywall-viewed:${user.id}`;
      let alreadyTracked = false;
      try {
        alreadyTracked = Boolean(window.sessionStorage.getItem(key));
        if (!alreadyTracked) window.sessionStorage.setItem(key, "viewed");
      } catch {
        // Storage can be unavailable under stricter privacy settings.
      }
      if (!alreadyTracked) window.__lovableEvents?.track?.("project.paywall_viewed");
    }
  }, [access.data?.kind, user.id]);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [smartOpen, setSmartOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [suggestion, setSuggestion] = useState<TransactionSuggestion | null>(null);
  const [defaultType, setDefaultType] = useState<TxType>("receita");

  const openNew = useCallback(
    (type: TxType = "receita", draft: TransactionSuggestion | null = null) => {
      setEditing(null);
      setSuggestion(draft);
      setDefaultType(type);
      setOpen(true);
    },
    [],
  );
  const openEdit = useCallback((tx: Transaction) => {
    setSuggestion(null);
    setEditing(tx);
    setOpen(true);
  }, []);
  const openSmart = useCallback(() => setSmartOpen(true), []);
  const useSuggestion = useCallback(
    (draft: TransactionSuggestion) => {
      setSmartOpen(false);
      openNew(draft.type, draft);
    },
    [openNew],
  );
  const api = useMemo<TxDialogApi>(
    () => ({ openNew, openEdit, openSmart }),
    [openNew, openEdit, openSmart],
  );

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <TxDialogContext.Provider value={api}>
      <PaymentTestModeBanner />
      <div className="min-h-dvh lg:flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-sidebar px-4 py-6 lg:flex">
          <Link to="/painel" className="px-2">
            <Logo />
          </Link>
          <Button
            size="lg"
            className="mt-8 w-full"
            onClick={() => openNew()}
            disabled={access.data?.kind === "locked"}
          >
            <Plus /> Novo lançamento
          </Button>
          <Button
            variant="outline"
            className="mt-2 w-full"
            onClick={openSmart}
            disabled={access.data?.kind === "locked"}
          >
            <Sparkles /> Descrever com IA
          </Button>
          <nav className="mt-6 flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                activeProps={{ className: "bg-sidebar-accent !text-foreground font-semibold" }}
              >
                <Icon className="size-[18px]" />
                {label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={signOut}
            className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <LogOut className="size-[18px]" /> Sair
          </button>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile top bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/85 px-4 py-3 backdrop-blur lg:hidden">
            <Link to="/painel">
              <Logo />
            </Link>
            <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sair">
              <LogOut />
            </Button>
          </header>

          {access.data?.kind === "trial" && (
            <div className="flex flex-wrap items-center justify-center gap-3 border-b bg-accent px-4 py-2 text-sm">
              <span>
                Teste grátis: falta{access.data.daysLeft > 1 ? "m" : ""}{" "}
                <b>
                  {access.data.daysLeft} dia{access.data.daysLeft > 1 ? "s" : ""}
                </b>
              </span>
              <BuyButton
                userId={user.id}
                email={user.email}
                trackingSource="trial_banner"
                size="sm"
              >
                Garantir acesso vitalício · {PRICE_LABEL}
              </BuyButton>
            </div>
          )}
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-32 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
            {access.data?.kind === "locked" && !isAccountPage ? (
              <Paywall userId={user.id} email={user.email} />
            ) : (
              <Outlet />
            )}
          </main>
        </div>
      </div>

      {/* Mobile FAB */}
      {access.data?.kind !== "locked" && (
        <button
          type="button"
          onClick={() => openNew()}
          aria-label="Novo lançamento"
          className="fixed bottom-24 right-4 z-40 grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-fab transition-transform active:scale-95 lg:hidden"
        >
          <Plus className="size-6" />
        </button>
      )}

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t bg-card/95 px-1 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1.5 backdrop-blur lg:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium text-muted-foreground"
            activeProps={{ className: "!text-primary font-semibold" }}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
      </nav>

      <SmartTransactionDialog
        open={smartOpen}
        onOpenChange={setSmartOpen}
        onUseSuggestion={useSuggestion}
      />
      <TransactionDialog
        open={open}
        onOpenChange={setOpen}
        transaction={editing}
        defaultType={defaultType}
        suggestion={suggestion}
      />
    </TxDialogContext.Provider>
  );
}
