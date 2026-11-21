# Medição do funil de vendas

## O que será medido
- Visita à página inicial usando as visualizações de página já coletadas pelo app.
- Clique em **Começar grátis** e abertura do formulário de cadastro.
- Cadastro concluído por e-mail, Google ou Lovable, sem registrar e-mail, nome ou identificação da pessoa.
- Abertura do checkout, indicando se veio do aviso de teste grátis ou da tela de bloqueio, e se estava em teste ou produção.
- Falha ao abrir o checkout, visualização da tela de bloqueio e compra confirmada após a liberação do acesso.

## Implementação técnica
- Emitir eventos `project.*` nos handlers que já executam essas ações, usando `window.__lovableEvents`.
- Registrar cada evento e suas propriedades em `.lovable/events.json`, sem dados pessoais, textos livres ou identificadores de usuário.
- Validar o catálogo, conferir os pontos de chamada no código e testar que os cliques e cadastros continuam funcionando.
- Entregar uma consulta pronta para acompanhar o funil por visita após publicar e usar a prévia pública.
