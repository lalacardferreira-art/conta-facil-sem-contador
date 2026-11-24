import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isRecoveryHash } from "@/lib/account";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha — Calcula Pronto" },
      { name: "description", content: "Crie uma nova senha para sua conta do Calcula Pronto." },
      { property: "og:title", content: "Nova senha — Calcula Pronto" },
      { property: "og:description", content: "Crie uma nova senha para sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [recovery, setRecovery] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setRecovery(isRecoveryHash(window.location.hash));
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (recovery !== true) return;
    if (password.length < 6) {
      toast.error("A senha precisa ter pelo menos 6 caracteres");
      return;
    }
    if (password.length > 72) {
      toast.error("A senha pode ter no máximo 72 caracteres");
      return;
    }
    if (password !== confirm) {
      toast.error("As senhas não são iguais");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      toast.error("O link expirou ou é inválido. Peça um novo.");
      return;
    }
    toast.success("Senha alterada!");
    navigate({ to: "/painel", replace: true });
  };

  return (
    <div className="bg-ledger flex min-h-dvh flex-col items-center px-5 py-5">
      <div className="w-full max-w-md">
        <Logo />
        {recovery === null ? (
          <p className="mt-8 rounded-3xl border bg-card p-8 text-center text-sm text-muted-foreground shadow-lift">
            Verificando seu link…
          </p>
        ) : !recovery ? (
          <div className="mt-8 rounded-3xl border bg-card p-6 text-center shadow-lift sm:p-8">
            <h1 className="font-display text-2xl font-bold">Use o link do seu e-mail</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Para proteger sua conta, a nova senha só pode ser criada pelo link de recuperação
              enviado ao seu e-mail.
            </p>
            <Button asChild className="mt-6 w-full" size="lg">
              <Link to="/auth">Pedir um novo link</Link>
            </Button>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="mt-8 space-y-4 rounded-3xl border bg-card p-6 shadow-lift sm:p-8"
          >
            <h1 className="font-display text-2xl font-bold">Crie uma nova senha</h1>
            <div className="space-y-1.5">
              <Label htmlFor="pw">Nova senha</Label>
              <Input
                id="pw"
                type="password"
                autoComplete="new-password"
                value={password}
                maxLength={72}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pw2">Repita a senha</Label>
              <Input
                id="pw2"
                type="password"
                autoComplete="new-password"
                value={confirm}
                maxLength={72}
                onChange={(e) => setConfirm(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading && <Loader2 className="animate-spin" />}
              Salvar nova senha
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
