import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { Transaction } from "@/lib/finance";
import { formatBRL, formatDayLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TxRow({
  tx,
  onClick,
  showDate = true,
}: {
  tx: Transaction;
  onClick?: () => void;
  showDate?: boolean;
}) {
  const income = tx.type === "receita";
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-muted"
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          income ? "bg-income-soft text-income" : "bg-expense-soft text-expense",
        )}
      >
        {income ? <ArrowDownLeft className="size-5" /> : <ArrowUpRight className="size-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{tx.description}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {tx.category}
          {showDate && ` · ${formatDayLabel(tx.occurred_on)}`}
        </span>
      </span>
      <span
        className={cn("num shrink-0 text-sm font-bold", income ? "text-income" : "text-expense")}
      >
        {income ? "+" : "−"} {formatBRL(Number(tx.amount))}
      </span>
    </button>
  );
}
