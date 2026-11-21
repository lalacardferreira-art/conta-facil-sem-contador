import { useState } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { initializePaddle, getPaddlePriceId } from "@/lib/paddle";
import { PRICE_ID, PRICE_LABEL } from "@/lib/access";

export function BuyButton({
  userId,
  email,
  children,
  ...props
}: { userId: string; email?: string | undefined } & ButtonProps) {
  const [loading, setLoading] = useState(false);
  const buy = async () => {
    setLoading(true);
    try {
      await initializePaddle();
      const priceId = await getPaddlePriceId(PRICE_ID);
      window.Paddle.Checkout.open({
        items: [{ priceId, quantity: 1 }],
        customer: email ? { email } : undefined,
        customData: { userId },
        settings: {
          displayMode: "overlay",
          locale: "pt-BR",
          successUrl: `${window.location.origin}/painel?compra=ok`,
          allowLogout: false,
          variant: "one-page",
        },
      });
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível abrir o pagamento. Tente de novo.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <Button onClick={buy} disabled={loading} {...props}>
      {children ?? `Comprar acesso vitalício · ${PRICE_LABEL}`}
    </Button>
  );
}
