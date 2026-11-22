import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Calcula Pronto" },
      { name: "description", content: "Entre ou crie sua conta grátis no Calcula Pronto." },
      { property: "og:title", content: "Entrar — Calcula Pronto" },
      { property: "og:description", content: "Entre ou crie sua conta grátis no Calcula Pronto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

type Mode = "entrar" | "criar" | "esqueci";

const emailSchema = z.string().trim().email("E-mail inválido").max(255);
const passwordSchema = z.string().min(6, "A senha precisa ter pelo menos 6 caracteres").max(72);

function translate(msg: string) {
  if (/invalid login/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/not confirmed/i.test(msg)) return "Confirme seu e-mail antes de entrar.";
  if (/already registered|already exists/i.test(msg))
    return "Este e-mail já tem conta. Tente entrar.";
  if (/rate limit/i.test(msg)) return "Muitas tentativas. Aguarde um pouco.";
  if (/pwned|leaked|weak/i.test(msg)) return "Essa senha é fácil de adivinhar. Escolha outra.";
  return "Algo deu errado. Tente de novo.";
}

const GoogleG = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="!size-[18px]"
  >
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<{ email: string; kind: "confirm" | "reset" } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/painel", replace: true });
    });
  }, [navigate]);

  const social = async (provider: "google" | "lovable") => {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error("Não foi possível entrar. Tente de novo.");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/painel", replace: true });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const em = emailSchema.safeParse(email);
    if (!em.success) {
      toast.error(em.error.issues[0]?.message ?? "E-mail inválido");
      return;
    }

    setLoading(true);
    try {
      if (mode === "esqueci") {
        const { error } = await supabase.auth.resetPasswordForEmail(em.data, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSentTo({ email: em.data, kind: "reset" });
        return;
      }
      const pw = passwordSchema.safeParse(password);
      if (!pw.success) {
        toast.error(pw.error.issues[0]?.message ?? "Senha inválida");
        return;
      }

      if (mode === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({
          email: em.data,
          password: pw.data,
        });
        if (error) throw error;
        navigate({ to: "/painel", replace: true });
      } else {
        const companyName = company.trim().slice(0, 100);
        const { data, error } = await supabase.auth.signUp({
          email: em.data,
          password: pw.data,
          options: {
            emailRedirectTo: window.location.origin,
            data: companyName ? { company_name: companyName } : {},
          },
        });
        if (error) throw error;
        window.__lovableEvents?.track?.("project.signup_completed", {
          provider: "email",
          confirmation_required: !data.session,
        });
        window.fbq?.("track", "CompleteRegistration");
        if (data.session) navigate({ to: "/painel", replace: true });
        else setSentTo({ email: em.data, kind: "confirm" });
      }
    } catch (err) {
      toast.error(translate(err instanceof Error ? err.message : ""));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-ledger flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-md px-5 py-5">
        <Link to="/">
          <Logo />
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-12">
        <div className="animate-rise rounded-3xl border bg-card p-6 shadow-lift sm:p-8">
          {sentTo ? (
            <div className="py-4 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
                <MailCheck className="size-7" />
              </span>
              <h1 className="mt-4 font-display text-2xl font-bold">Confira seu e-mail</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {sentTo.kind === "confirm"
                  ? "Enviamos um link de confirmação para "
                  : "Enviamos um link para criar uma nova senha para "}
                <strong className="text-foreground">{sentTo.email}</strong>.
              </p>
              <Button
                variant="outline"
                className="mt-6"
                onClick={() => {
                  setSentTo(null);
                  setMode("entrar");
                }}
              >
                Voltar para entrar
              </Button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl font-bold">
                {mode === "entrar" && "Bem-vindo de volta"}
                {mode === "criar" && "Crie sua conta grátis"}
                {mode === "esqueci" && "Esqueceu a senha?"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === "esqueci"
                  ? "Digite seu e-mail e enviaremos um link."
                  : "Suas contas organizadas em poucos minutos."}
              </p>

              {mode !== "esqueci" && (
                <>
                  <div className="mt-6 grid gap-2">
                    <Button
                      type="button"
                      variant="google"
                      size="lg"
                      onClick={() => social("google")}
                    >
                      <GoogleG /> Continuar com Google
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => social("lovable")}
                    >
                      <LovableMark className="!size-[18px]" /> Continuar com Lovable
                    </Button>
                  </div>
                  <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" /> ou com e-mail
                    <span className="h-px flex-1 bg-border" />
                  </div>
                </>
              )}

              <form onSubmit={onSubmit} className={cn("space-y-4", mode === "esqueci" && "mt-6")}>
                {mode === "criar" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="company">Nome da empresa</Label>
                    <Input
                      id="company"
                      placeholder="Ex.: Doces da Ana"
                      value={company}
                      maxLength={100}
                      onChange={(e) => setCompany(e.target.value)}
                      className="h-11 rounded-xl"
                    />
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 rounded-xl"
                  />
                </div>
                {mode !== "esqueci" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Senha</Label>
                      {mode === "entrar" && (
                        <button
                          type="button"
                          onClick={() => setMode("esqueci")}
                          className="text-xs font-semibold text-primary"
                        >
                          Esqueci a senha
                        </button>
                      )}
                    </div>
                    <Input
                      id="password"
                      type="password"
                      autoComplete={mode === "criar" ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 rounded-xl"
                    />
                  </div>
                )}
                <Button type="submit" size="lg" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="animate-spin" />}
                  {mode === "entrar" && "Entrar"}
                  {mode === "criar" && "Criar conta"}
                  {mode === "esqueci" && "Enviar link"}
                </Button>
              </form>

              <p className="mt-6 text-center text-sm text-muted-foreground">
                {mode === "entrar" ? "Ainda não tem conta? " : "Já tem conta? "}
                <button
                  type="button"
                  className="font-semibold text-primary"
                  onClick={() => {
                    const nextMode = mode === "entrar" ? "criar" : "entrar";
                    if (nextMode === "criar") {
                      window.__lovableEvents?.track?.("project.signup_form_opened");
                    }
                    setMode(nextMode);
                  }}
                >
                  {mode === "entrar" ? "Criar conta" : "Entrar"}
                </button>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
