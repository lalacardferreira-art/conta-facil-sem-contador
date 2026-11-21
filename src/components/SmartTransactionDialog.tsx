import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDownLeft, ArrowUpRight, Lightbulb, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { classifyTransaction } from "@/lib/smart-entry.functions";
import type { TransactionSuggestion } from "@/lib/smart-entry";
import { formatBRL, formatDateLong, todayISO } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUseSuggestion: (suggestion: TransactionSuggestion) => void;
}

export function SmartTransactionDialog({ open, onOpenChange, onUseSuggestion }: Props) {
  const classify = useServerFn(classifyTransaction);
  const [text, setText] = useState("");
  const [result, setResult] = useState<TransactionSuggestion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const analyze = async (event: FormEvent) => {
    event.preventDefault();
    if (text.trim().length < 3) {
      setError("Descreva a entrada ou saída com um pouco mais de detalhe.");
      return;
    }
    setPending(true);
    setError(null);
    setResult(null);
    try {
      const response = await classify({ data: { text, today: todayISO() } });
      if (response.ok) setResult(response.suggestion);
      else setError(response.message);
    } catch {
      setError("Não foi possível conectar agora. Seu texto foi preservado; tente novamente.");
    } finally {
      setPending(false);
    }
  };

  const useSuggestion = () => {
    if (!result) return;
    onUseSuggestion(result);
    setText("");
    setResult(null);
    setError(null);
  };

  const income = result?.type === "receita";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <span className="mb-1 grid size-11 place-items-center rounded-2xl bg-accent text-accent-foreground">
            <Sparkles className="size-5" />
          </span>
          <DialogTitle className="font-display text-2xl">Descreva. A gente organiza.</DialogTitle>
          <DialogDescription>
            Conte o que entrou ou saiu. A IA classifica e explica o efeito no seu caixa.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={analyze} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="smart-entry-text">O que aconteceu?</Label>
            <Textarea
              id="smart-entry-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={500}
              rows={4}
              autoFocus
              disabled={pending}
              placeholder="Ex.: Recebi R$ 850 da Maria pelo serviço de hoje"
              className="min-h-28 resize-none rounded-2xl bg-card p-4 text-base leading-relaxed"
            />
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>Inclua o valor para um preenchimento completo.</span>
              <span className="num shrink-0">{text.length}/500</span>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-2xl bg-expense-soft px-4 py-3 text-sm text-expense">
              {error}
            </p>
          )}

          {pending && (
            <div
              className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-4 text-sm text-muted-foreground"
              aria-live="polite"
            >
              <Loader2 className="size-5 animate-spin text-primary" />
              Entendendo o movimento e seu impacto no caixa…
            </div>
          )}

          {result && !pending && (
            <section
              className="animate-rise space-y-4 rounded-3xl border bg-card p-4 shadow-card"
              aria-live="polite"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                      income ? "bg-income-soft text-income" : "bg-expense-soft text-expense",
                    )}
                  >
                    {income ? (
                      <ArrowDownLeft className="size-3.5" />
                    ) : (
                      <ArrowUpRight className="size-3.5" />
                    )}
                    {income ? "Entrada" : "Saída"}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-bold">{result.description}</h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {result.category} · {formatDateLong(result.occurred_on)}
                  </p>
                </div>
                <p
                  className={cn(
                    "num shrink-0 font-display text-xl font-bold",
                    income ? "text-income" : "text-expense",
                  )}
                >
                  {result.amount == null
                    ? "Valor a informar"
                    : `${income ? "+" : "−"}${formatBRL(result.amount)}`}
                </p>
              </div>

              <div className="flex gap-3 rounded-2xl bg-accent/60 p-4">
                <Lightbulb className="mt-0.5 size-5 shrink-0 text-accent-foreground" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-accent-foreground">
                    Impacto no caixa
                  </p>
                  <p className="mt-1 text-sm leading-relaxed">{result.impact}</p>
                </div>
              </div>
            </section>
          )}

          {result && !pending ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="submit" variant="outline" disabled={text.trim().length < 3}>
                Analisar de novo
              </Button>
              <Button type="button" size="lg" onClick={useSuggestion}>
                Revisar e salvar
              </Button>
            </div>
          ) : (
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={pending || text.trim().length < 3}
            >
              {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {pending ? "Analisando…" : "Analisar com IA"}
            </Button>
          )}
        </form>

        <p className="text-center text-xs text-muted-foreground">
          A IA pode errar. Confira os dados antes de salvar o lançamento.
        </p>
      </DialogContent>
    </Dialog>
  );
}
