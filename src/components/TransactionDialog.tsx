import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, Loader2, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { categoriesFor, type Transaction, type TxType } from "@/lib/finance";
import type { TransactionSuggestion } from "@/lib/smart-entry";
import { formatAmountInput, parseBRL, todayISO } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const schema = z.object({
  type: z.enum(["receita", "despesa"]),
  description: z
    .string()
    .trim()
    .min(1, "Escreva uma descrição curta")
    .max(140, "Use no máximo 140 caracteres"),
  amount: z
    .number({ invalid_type_error: "Informe o valor" })
    .positive("O valor precisa ser maior que zero")
    .max(999_999_999, "Valor muito alto"),
  category: z.string().min(1, "Escolha uma categoria").max(60),
  occurred_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha uma data"),
});

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
  defaultType: TxType;
  suggestion: TransactionSuggestion | null;
}

export function TransactionDialog({
  open,
  onOpenChange,
  transaction,
  defaultType,
  suggestion,
}: Props) {
  const queryClient = useQueryClient();
  const [type, setType] = useState<TxType>(defaultType);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(categoriesFor(defaultType)[0] ?? "Outros");
  const [date, setDate] = useState(todayISO());
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    if (transaction) {
      const t = transaction.type === "receita" ? "receita" : "despesa";
      setType(t);
      setAmount(formatAmountInput(Number(transaction.amount)));
      setDescription(transaction.description);
      setCategory(transaction.category);
      setDate(transaction.occurred_on);
    } else {
      const nextType = suggestion?.type ?? defaultType;
      setType(nextType);
      setAmount(suggestion?.amount == null ? "" : formatAmountInput(suggestion.amount));
      setDescription(suggestion?.description ?? "");
      setCategory(suggestion?.category ?? categoriesFor(nextType)[0] ?? "Outros");
      setDate(suggestion?.occurred_on ?? todayISO());
    }
  }, [open, transaction, defaultType, suggestion]);

  const changeType = (t: TxType) => {
    setType(t);
    const list = categoriesFor(t);
    if (!list.includes(category)) setCategory(list[0] ?? "Outros");
  };

  const done = (msg: string) => {
    queryClient.invalidateQueries({ queryKey: ["transactions"] });
    toast.success(msg);
    onOpenChange(false);
  };

  const save = useMutation({
    mutationFn: async (values: z.infer<typeof schema>) => {
      if (transaction) {
        const { error } = await supabase
          .from("transactions")
          .update(values)
          .eq("id", transaction.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("transactions").insert(values);
        if (error) throw error;
      }
    },
    onSuccess: () => done(transaction ? "Lançamento atualizado" : "Lançamento salvo"),
    onError: () => toast.error("Não foi possível salvar. Tente de novo."),
  });

  const remove = useMutation({
    mutationFn: async () => {
      if (!transaction) return;
      const { error } = await supabase.from("transactions").delete().eq("id", transaction.id);
      if (error) throw error;
    },
    onSuccess: () => done("Lançamento apagado"),
    onError: () => toast.error("Não foi possível apagar. Tente de novo."),
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({
      type,
      description,
      amount: parseBRL(amount) ?? Number.NaN,
      category,
      occurred_on: date,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Confira os campos");
      return;
    }
    save.mutate(parsed.data);
  };

  const income = type === "receita";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {transaction ? "Editar lançamento" : "Novo lançamento"}
          </DialogTitle>
          <DialogDescription>
            {income ? "Dinheiro que entrou na empresa." : "Dinheiro que saiu da empresa."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          {suggestion && !transaction && (
            <div className="flex gap-2 rounded-2xl bg-accent/60 px-3 py-2.5 text-xs leading-relaxed text-accent-foreground">
              <Sparkles className="mt-0.5 size-4 shrink-0" />
              Sugestão preenchida pela IA. Confira todos os campos antes de salvar.
            </div>
          )}
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo">
            {(["receita", "despesa"] as const).map((t) => {
              const active = type === t;
              const isIncome = t === "receita";
              return (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => changeType(t)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-semibold transition-colors",
                    active && isIncome && "border-income bg-income-soft text-income",
                    active && !isIncome && "border-expense bg-expense-soft text-expense",
                    !active && "border-border bg-card text-muted-foreground hover:bg-muted",
                  )}
                >
                  {isIncome ? (
                    <ArrowDownLeft className="size-4" />
                  ) : (
                    <ArrowUpRight className="size-4" />
                  )}
                  {isIncome ? "Entrada" : "Saída"}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-amount">Valor</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-lg font-semibold text-muted-foreground">
                R$
              </span>
              <Input
                id="tx-amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0,00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="num h-14 rounded-xl pl-12 font-display text-2xl font-bold"
                autoFocus={!transaction}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-desc">Descrição</Label>
            <Input
              id="tx-desc"
              placeholder={income ? "Ex.: Venda para cliente João" : "Ex.: Conta de luz"}
              value={description}
              maxLength={140}
              onChange={(e) => setDescription(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select value={category} onValueChange={(v) => v && setCategory(v)}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categoriesFor(type).map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                  {!categoriesFor(type).includes(category) && (
                    <SelectItem value={category}>{category}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tx-date">Data</Label>
              <Input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
            {transaction ? (
              <Button
                type="button"
                variant={confirmDelete ? "destructive" : "ghost"}
                onClick={() => (confirmDelete ? remove.mutate() : setConfirmDelete(true))}
                disabled={remove.isPending}
              >
                <Trash2 />
                {confirmDelete ? "Toque de novo para apagar" : "Apagar"}
              </Button>
            ) : (
              <span />
            )}
            <Button
              type="submit"
              size="lg"
              variant={income ? "income" : "expense"}
              disabled={save.isPending}
            >
              {save.isPending && <Loader2 className="animate-spin" />}
              {transaction ? "Salvar alterações" : income ? "Salvar entrada" : "Salvar saída"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
