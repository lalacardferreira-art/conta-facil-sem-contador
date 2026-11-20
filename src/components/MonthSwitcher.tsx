import { ChevronLeft, ChevronRight } from "lucide-react";
import { currentMonthKey, monthLabel, shiftMonth } from "@/lib/format";

export function MonthSwitcher({
  value,
  onChange,
}: {
  value: string;
  onChange: (k: string) => void;
}) {
  const isCurrent = value === currentMonthKey();
  return (
    <div className="inline-flex items-center gap-1 rounded-full border bg-card p-1 shadow-card">
      <button
        type="button"
        aria-label="Mês anterior"
        onClick={() => onChange(shiftMonth(value, -1))}
        className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-36 px-1 text-center text-sm font-semibold first-letter:uppercase">
        {monthLabel(value)}
      </span>
      <button
        type="button"
        aria-label="Próximo mês"
        onClick={() => onChange(shiftMonth(value, 1))}
        className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ChevronRight className="size-4" />
      </button>
      {!isCurrent && (
        <button
          type="button"
          onClick={() => onChange(currentMonthKey())}
          className="ml-1 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground"
        >
          Hoje
        </button>
      )}
    </div>
  );
}
