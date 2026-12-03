import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { CheckCircle2, KeyRound, Loader2, Mail, ReceiptText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { brokeredPreviewStorage } from "@/integrations/supabase/previewAuthStorage";
import { accessQuery, PRICE_LABEL } from "@/lib/access";
import { deleteAccount } from "@/lib/account.functions";
import { DELETE_ACCOUNT_CONFIRMATION } from "@/lib/account";
import { formatBRL } from "@/lib/format";
import { getPaddleEnvironment } from "@/lib/paddle-environment";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const purchasesQuery = (userId: string) =>
  queryOptions({
    queryKey: ["purchases", userId, getPaddleEnvironment()],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("purchases")
        .select("id,created_at,status,price_id")
        .eq("user_id", userId)
        .eq("environment", getPaddleEnvironment())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const Route = createFileRoute("/_authenticated/conta")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(accessQuery(context.user.id)),
      context.queryClient.ensureQueryData(purchasesQuery(context.user.id)),
    ]),
  head: () => ({
    meta: [
      { title: "Conta e acesso — Calcula Pronto" },
      { name: "description", content: "Gerencie seu acesso, compras, senha e dados da conta." },
      { property: "og:title", content: "Conta e acesso — Calcula Pronto" },
      { property: "og:description", content: "Gerencie seu acesso, compras e dados da conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AccountPage,
});

const emailSchema = z.string().trim().email("Informe um e-mail válido").max(255);

async function clearDeletedAccountSession() {
  supabase.auth.stopAutoRefresh();
  const supabaseUrl = import.meta.env["VITE_SUPABASE_URL"] as string;
  const hostPrefix = new URL(supabaseUrl).hostname.split(".")[0];
  const storage = brokeredPreviewStorage();
  await storage?.removeItem(`sb-${hostPrefix}-auth-token`);
}

function AccountPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: access } = useSuspenseQuery(accessQuery(user.id));
  const { data: purchases } = useSuspenseQuery(purchasesQuery(user.id));
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");

  const hasEmailIdentity =
    user.identities?.some((identity) => identity.provider === "email") ??
    user.app_metadata.provider === "email";

  const changeEmail = useMutation({
    mutationFn: async (email: string) => {
      const { error } = await supabase.auth.updateUser({ email });
      if (error) throw error;
    },
    onSuccess: () => {
      setNewEmail("");
      toast.success("Confira seu e-mail para confirmar a troca.");
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : "";
      toast.error(
        /not allowed|placeholder|reserved|mistyped/i.test(message)
          ? "Esse endereço de e-mail não é aceito. Confira se digitou corretamente."
          : "Não foi possível trocar o e-mail. Tente de novo.",
      );
    },
  });

  const changePassword = useMutation({
    mutationFn: async ({ current, next }: { current: string; next: string }) => {
      const { error } = await supabase.auth.updateUser({
        password: next,
        current_password: current,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setPasswordConfirm("");
      toast.success("Senha alterada com segurança.");
    },
    onError: () =>
      toast.error("Não foi possível trocar a senha. Confira a senha atual e tente de novo."),
  });

  const removeAccount = useMutation({
    mutationFn: async () => {
      await deleteAccount({ data: { confirmation: DELETE_ACCOUNT_CONFIRMATION } });
    },
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      await clearDeletedAccountSession();
      toast.success("Sua conta e seus dados foram excluídos.");
      navigate({ to: "/auth", replace: true });
    },
    onError: () => toast.error("Não foi possível excluir a conta. Tente de novo."),
  });

  const submitEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = emailSchema.safeParse(newEmail);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "E-mail inválido");
      return;
    }
    if (parsed.data.toLowerCase() === user.email?.toLowerCase()) {
      toast.error("O novo e-mail é igual ao atual.");
      return;
    }
    changeEmail.mutate(parsed.data);
  };

  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error("Informe sua senha atual.");
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 72) {
      toast.error("A nova senha precisa ter entre 6 e 72 caracteres.");
      return;
    }
    if (newPassword !== passwordConfirm) {
      toast.error("As novas senhas não são iguais.");
      return;
    }
    changePassword.mutate({ current: currentPassword, next: newPassword });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold sm:text-3xl">Conta e acesso</h1>
        <p className="text-sm text-muted-foreground">
          Seus dados de entrada, compras e opções de privacidade.
        </p>
      </div>

      <section className="rounded-3xl border bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
            <CheckCircle2 className="size-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold">
              {access.kind === "paid"
                ? access.pro
                  ? "Calcula Pro ativo"
                  : "Plano Básico · acesso vitalício ativo"
                : access.kind === "pending"
                  ? "Pagamento em análise"
                  : "Acesso ainda não liberado"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {access.kind === "paid"
                ? `Você pagou ${PRICE_LABEL} uma única vez. Não há mensalidade nem renovação.`
                : access.kind === "pending"
                  ? "O acesso é liberado assim que o Mercado Pago aprovar o pagamento."
                  : `Compre o Plano Básico por ${PRICE_LABEL}, pagamento único, para lançar e editar seus dados.`}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-2">
          <ReceiptText className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">Compras</h2>
        </div>
        {purchases.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Nenhuma compra neste modo.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {purchases.map((purchase) => (
              <li key={purchase.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-semibold">Calcula Pronto · acesso vitalício</p>
                  <p className="text-xs text-muted-foreground">
                    {new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(
                      new Date(purchase.created_at),
                    )}
                    {" · "}Pagamento único, sem renovação
                  </p>
                </div>
                <div className="text-right">
                  <p className="num font-semibold">{formatBRL(29.9)}</p>
                  <p className={purchase.status === "refunded" ? "text-xs text-expense" : "text-xs text-income"}>
                    {purchase.status === "refunded"
                      ? "Reembolsado"
                      : purchase.status === "pending"
                        ? "Pagamento em análise"
                        : "Pagamento confirmado"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Precisa pedir reembolso? Consulte a{" "}
          <Link to="/reembolso" className="font-semibold text-primary underline">
            política de reembolso
          </Link>
          .
        </p>
      </section>

      <section className="rounded-3xl border bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-2">
          <Mail className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">E-mail da conta</h2>
        </div>
        <p className="mt-3 text-sm">
          Atual: <strong>{user.email}</strong>
        </p>
        <form onSubmit={submitEmail} className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="new-email">Novo e-mail</Label>
            <Input
              id="new-email"
              type="email"
              autoComplete="email"
              value={newEmail}
              maxLength={255}
              onChange={(e) => setNewEmail(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <Button type="submit" variant="outline" disabled={changeEmail.isPending || !newEmail.trim()}>
            {changeEmail.isPending && <Loader2 className="animate-spin" />}
            Trocar e-mail
          </Button>
        </form>
      </section>

      <section className="rounded-3xl border bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="size-5 text-primary" />
          <h2 className="font-display text-lg font-bold">Senha</h2>
        </div>
        {hasEmailIdentity ? (
          <form onSubmit={submitPassword} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="current-password">Senha atual</Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                maxLength={72}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new-password">Nova senha</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  maxLength={72}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Repita a nova senha</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={passwordConfirm}
                  maxLength={72}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
            </div>
            <Button type="submit" variant="outline" disabled={changePassword.isPending}>
              {changePassword.isPending && <Loader2 className="animate-spin" />}
              Alterar senha
            </Button>
          </form>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            Você entra com Google ou Lovable. Sua senha é gerenciada por esse provedor.
          </p>
        )}
      </section>

      <section className="rounded-3xl border border-expense/30 bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-2">
          <Trash2 className="size-5 text-expense" />
          <h2 className="font-display text-lg font-bold">Excluir conta</h2>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Isso exclui permanentemente sua conta, lançamentos e histórico de compras do app. Peça um
          reembolso antes de excluir, se for o caso; excluir a conta não solicita reembolso.
        </p>
        <Button type="button" variant="destructive" className="mt-4" onClick={() => setDeleteOpen(true)}>
          Excluir minha conta e dados
        </Button>
      </section>

      <Dialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) setDeleteText("");
        }}
      >
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir permanentemente?</DialogTitle>
            <DialogDescription>
              Esta ação não pode ser desfeita. Digite {DELETE_ACCOUNT_CONFIRMATION} para confirmar.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="delete-confirmation">Confirmação</Label>
            <Input
              id="delete-confirmation"
              value={deleteText}
              autoComplete="off"
              onChange={(e) => setDeleteText(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteText !== DELETE_ACCOUNT_CONFIRMATION || removeAccount.isPending}
              onClick={() => removeAccount.mutate()}
            >
              {removeAccount.isPending && <Loader2 className="animate-spin" />}
              Excluir definitivamente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
