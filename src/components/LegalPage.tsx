import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const SELLER = "57.295.067 Larissa Cardoso Ferreira Barros";
export const SUPPORT_NOTE = "pelo e-mail usado na compra";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="mx-auto max-w-3xl px-5 py-5">
        <Link to="/"><Logo /></Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-20">
        <h1 className="font-display text-3xl font-extrabold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Atualizado em 21 de novembro de 2026</p>
        <div className="mt-8 space-y-4 leading-relaxed [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
      </main>
      <LegalFooter />
    </div>
  );
}

export function LegalFooter() {
  return (
    <footer className="border-t bg-background/70 py-6 text-center text-xs text-muted-foreground">
      <nav className="mb-2 flex justify-center gap-4">
        <Link to="/planos" className="hover:underline">Planos</Link>
        <Link to="/termos" className="hover:underline">Termos de uso</Link>
        <Link to="/reembolso" className="hover:underline">Reembolso</Link>
        <Link to="/privacidade" className="hover:underline">Privacidade</Link>
      </nav>
      Calcula Pronto · {SELLER} · Os valores de imposto são estimativas para planejamento.
    </footer>
  );
}
