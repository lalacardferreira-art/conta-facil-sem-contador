import { useState } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { initializePaddle, getPaddleEnvironment, getPaddlePriceId } from "@/lib/paddle";
import { PRICE_ID, PRICE_LABEL } from "@/lib/access";

export function BuyButton({
  userId,
  email,
  trackingSource,
  children,
  ...props
}: {
  userId: string;
  email?: string | undefined;
  trackingSource: "trial_banner" | "paywall";
} & ButtonProps) {
  const [loading, setLoading] = useState(false);
  const buy = async () => {
    setLoading(true);
    const environment = getPaddleEnvironment();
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
      window.__lovableEvents?.track?.("project.checkout_opened", {
        source: trackingSource,
        environment,
        value: 29.9,
        currency: "BRL",
      });
      window.fbq?.("track", "InitiateCheckout", { value: 29.9, currency: "BRL" });
    } catch (e) {
      window.__lovableEvents?.track?.("project.checkout_failed", {
        source: trackingSource,
        environment,
      });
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
