import { useCallback, useMemo, useState } from "react";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  Building2,
  FileBarChart,
  Landmark,
  LayoutDashboard,
  LogOut,
  Plus,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo, LogoMark } from "@/components/Logo";
import { TransactionDialog } from "@/components/TransactionDialog";
import { TxDialogContext, type TxDialogApi } from "@/components/tx-dialog-context";
import { Button } from "@/components/ui/button";
import type { Transaction, TxType } from "@/lib/finance";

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
] as const;

function AppShell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [defaultType, setDefaultType] = useState<TxType>("receita");

  const openNew = useCallback((type: TxType = "receita") => {
    setEditing(null);
    setDefaultType(type);
    setOpen(true);
  }, []);
  const openEdit = useCallback((tx: Transaction) => {
    setEditing(tx);
    setOpen(true);
  }, []);
  const api = useMemo<TxDialogApi>(() => ({ openNew, openEdit }), [openNew, openEdit]);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <TxDialogContext.Provider value={api}>
      <div className="min-h-dvh lg:flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-sidebar px-4 py-6 lg:flex">
          <Link to="/painel" className="px-2">
            <Logo />
          </Link>
          <Button size="lg" className="mt-8 w-full" onClick={() => openNew()}>
            <Plus /> Novo lançamento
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

          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-32 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Mobile FAB */}
      <button
        type="button"
        onClick={() => openNew()}
        aria-label="Novo lançamento"
        className="fixed bottom-24 right-4 z-40 grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-fab transition-transform active:scale-95 lg:hidden"
      >
        <Plus className="size-6" />
      </button>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card/95 px-1 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1.5 backdrop-blur lg:hidden">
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

      <TransactionDialog
        open={open}
        onOpenChange={setOpen}
        transaction={editing}
        defaultType={defaultType}
      />
    </TxDialogContext.Provider>
  );
}
