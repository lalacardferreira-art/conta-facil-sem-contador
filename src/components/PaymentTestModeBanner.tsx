import { getPaddleEnvironment } from "@/lib/paddle";

export function PaymentTestModeBanner() {
  if (getPaddleEnvironment() !== "sandbox") return null;
  return (
    <div className="w-full border-b bg-highlight px-4 py-2 text-center text-xs font-semibold text-highlight-foreground">
      Modo de teste: nenhum pagamento feito aqui é cobrado de verdade.
    </div>
  );
}
