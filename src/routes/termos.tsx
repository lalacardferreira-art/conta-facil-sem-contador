import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, SELLER } from "@/components/LegalPage";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: "Termos de uso — Calcula Pronto" },
      { name: "description", content: "Termos de uso do Calcula Pronto, app de contas para MEI e Simples Nacional." },
      { property: "og:title", content: "Termos de uso — Calcula Pronto" },
      { property: "og:description", content: "Regras de uso do Calcula Pronto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <LegalPage title="Termos de uso">
      <p>
        O Calcula Pronto é oferecido por <b>{SELLER}</b> ("nós"). Ao usar o app, você contrata conosco
        e concorda com estes termos. Se não concordar, não use o serviço.
      </p>
      <h2>O serviço</h2>
      <p>
        App para registrar entradas e saídas, ver lucro e relatórios e estimar impostos de MEI e
        Simples Nacional. As estimativas de imposto servem para planejamento e não substituem a guia
        oficial nem orientação contábil profissional.
      </p>
      <h2>Conta</h2>
      <p>
        Você deve ter idade legal ou autorização para representar sua empresa, informar dados
        corretos e manter sua senha em sigilo. Você responde pelo que for feito na sua conta.
      </p>
      <h2>Uso proibido</h2>
      <ul>
        <li>usar o serviço para fins ilegais, fraude ou spam;</li>
        <li>violar direitos de propriedade intelectual;</li>
        <li>interferir na segurança (vírus, testes de invasão, coleta automatizada de dados);</li>
        <li>copiar, revender ou fazer engenharia reversa do app.</li>
      </ul>
      <h2>Propriedade intelectual</h2>
      <p>O software, a marca e os materiais do Calcula Pronto são nossos. Você recebe uma licença pessoal, não exclusiva e intransferível de uso. Os dados que você lança continuam seus.</p>
      <h2>Pagamento</h2>
      <p>
        O acesso vitalício custa R$ 29,90 em pagamento único, após 7 dias de teste grátis. Nosso
        processo de compra é conduzido pela revendedora online Paddle.com. A Paddle.com é a
        Merchant of Record (vendedora oficial) de todos os nossos pedidos. A Paddle presta o
        atendimento sobre cobranças e cuida de devoluções. Pagamento, impostos e reembolsos seguem
        os{" "}
        <a className="underline" href="https://www.paddle.com/legal/checkout-buyer-terms" target="_blank" rel="noreferrer">
          Termos do Comprador da Paddle
        </a>.
      </p>
      <h2>Disponibilidade</h2>
      <p>Não garantimos funcionamento ininterrupto ou livre de erros. Na máxima extensão permitida por lei, o serviço é fornecido "como está", e nossa responsabilidade fica limitada ao valor que você pagou.</p>
      <h2>Suspensão</h2>
      <p>Podemos suspender ou encerrar o acesso em caso de violação grave destes termos, falta de pagamento, risco de segurança ou fraude, ou violações repetidas. Ao encerrar, você pode pedir a exportação ou exclusão dos seus dados.</p>
      <h2>Lei aplicável</h2>
      <p>Estes termos seguem as leis do Brasil.</p>
    </LegalPage>
  ),
});
