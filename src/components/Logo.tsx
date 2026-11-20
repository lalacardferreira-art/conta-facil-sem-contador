import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8", className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <rect x="8" y="11" width="16" height="3.2" rx="1.6" className="fill-highlight" />
      <rect x="8" y="18" width="16" height="3.2" rx="1.6" className="fill-highlight" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display text-lg font-bold tracking-tight text-foreground">
        Calcula Pronto
      </span>
    </span>
  );
}
