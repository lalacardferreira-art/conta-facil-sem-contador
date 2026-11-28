import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, SUPPORT_NOTE } from "@/components/LegalPage";

export const Route = createFileRoute("/reembolso")({
  head: () => ({
    meta: [
      { title: "Política de reembolso — Calcula Pronto" },
      { name: "description", content: "Garantia de 30 dias: peça o reembolso total do Calcula Pronto." },
      { property: "og:title", content: "Política de reembolso — Calcula Pronto" },
      { property: "og:description", content: "Garantia de 30 dias com reembolso total." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <LegalPage title="Política de reembolso">
      <p>
        Oferecemos <b>garantia de 30 dias</b>. Se não ficar satisfeito, peça o reembolso total em até
        30 dias da data da compra, sem precisar explicar o motivo.
      </p>
      <h2>Como pedir</h2>
      <p>
        Os reembolsos são processados pelo Mercado Pago, nossa empresa de pagamentos. Peça {SUPPORT_NOTE}.
        Após o reembolso, o acesso vitalício é cancelado.
      </p>
    </LegalPage>
  ),
});
