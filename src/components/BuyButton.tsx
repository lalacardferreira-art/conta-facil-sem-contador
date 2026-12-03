import { useState } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { PRICE_LABEL } from "@/lib/access";
import { BASIC_PRICE_BRL } from "@/lib/plans";
import { getPaddleEnvironment } from "@/lib/paddle-environment";
import { createMercadoPagoCheckout } from "@/utils/mercadopago.functions";

export function BuyButton({
  userId: _userId,
  email: _email,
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
      const { url } = await createMercadoPagoCheckout({ data: { origin: window.location.origin } });
      window.__lovableEvents?.track?.("project.checkout_opened", {
        source: trackingSource,
        environment,
        value: BASIC_PRICE_BRL,
        currency: "BRL",
      });
      window.fbq?.("track", "InitiateCheckout", { value: BASIC_PRICE_BRL, currency: "BRL" });
      window.location.assign(url);
    } catch (e) {
      window.__lovableEvents?.track?.("project.checkout_failed", { source: trackingSource, environment });
      console.error(e);
      toast.error("Não foi possível abrir o pagamento. Tente de novo.");
      setLoading(false);
    }
  };
  return (
    <Button onClick={buy} disabled={loading} {...props}>
      {children ?? `Comprar acesso vitalício · ${PRICE_LABEL}`}
    </Button>
  );
}
