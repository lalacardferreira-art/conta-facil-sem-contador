import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, SELLER } from "@/components/LegalPage";

export const Route = createFileRoute("/privacidade")({
  head: () => ({
    meta: [
      { title: "Privacidade — Calcula Pronto" },
      {
        name: "description",
        content: "Como o Calcula Pronto coleta, usa e protege seus dados (LGPD).",
      },
      { property: "og:title", content: "Privacidade — Calcula Pronto" },
      { property: "og:description", content: "Como cuidamos dos seus dados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <LegalPage title="Aviso de privacidade">
      <p>
        <b>{SELLER}</b> é a controladora dos seus dados pessoais no Calcula Pronto, nos termos da
        LGPD.
      </p>
      <h2>Dados que coletamos e por quê</h2>
      <ul>
        <li>
          <b>Nome, e-mail e senha:</b> criar e proteger sua conta (execução de contrato).
        </li>
        <li>
          <b>Dados da empresa e lançamentos:</b> prestar o serviço de controle financeiro (execução
          de contrato).
        </li>
        <li>
          <b>Endereço IP, dispositivo e uso:</b> segurança, prevenção de fraude, melhoria do app e
          medição do funil de vendas (interesse legítimo e, quando exigido, consentimento).
        </li>
        <li>
          <b>Mensagens de suporte:</b> atender você (execução de contrato).
        </li>
      </ul>
      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>Prestadores de serviço de hospedagem e infraestrutura;</li>
        <li>
          Paddle, revendedora oficial (Merchant of Record), para a venda, pagamentos, impostos e
          notas;
        </li>
        <li>
          Meta Platforms, para medir campanhas e conversões no Facebook e Instagram por meio do Meta
          Pixel;
        </li>
        <li>Assessores profissionais (jurídico, contábil);</li>
        <li>Autoridades, quando exigido por lei.</li>
      </ul>
      <h2>Por quanto tempo</h2>
      <p>
        Mantemos seus dados enquanto sua conta existir. Depois, eles são excluídos ou anonimizados,
        salvo obrigação legal de guarda.
      </p>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir acesso, correção, exclusão, portabilidade, informação sobre compartilhamento
        e revogar consentimento, além de reclamar à ANPD. Em <b>Conta e acesso</b>, você pode excluir
        sua conta e seus dados do app; essa ação não solicita reembolso automaticamente.
      </p>
      <h2>Segurança</h2>
      <p>
        Usamos criptografia, controle de acesso e isolamento de dados: cada conta só vê os próprios
        lançamentos.
      </p>
      <h2>Cookies</h2>
      <p>
        Usamos armazenamento essencial para manter você conectado e tecnologias de medição, como o
        Meta Pixel, para entender visitas, cadastros e vendas. Você pode bloquear cookies de
        publicidade no navegador; isso não impede o uso do app.
      </p>
    </LegalPage>
  ),
});
