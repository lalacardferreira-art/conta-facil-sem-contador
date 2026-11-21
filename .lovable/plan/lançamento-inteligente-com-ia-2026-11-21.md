# Lançamento inteligente com IA

## O que vai mudar
- Adicionar uma opção **Descrever com IA** ao lado do lançamento manual.
- Abrir uma janela onde a pessoa escreve livremente, por exemplo: “Recebi R$ 850 da Maria pelo serviço de hoje”.
- Classificar o texto como entrada ou saída, sugerir valor, descrição, categoria e data, e explicar em linguagem simples como aquele movimento afeta o caixa.
- Mostrar o resultado para conferência e permitir levar os dados ao formulário de lançamento já preenchido; nada será salvo sem confirmação.
- Manter o visual e a linguagem atuais do Calcula Pronto, inclusive no celular.

## Implementação técnica
- Criar uma função de servidor autenticada que valida o texto, confirma o acesso vigente e chama o AI Gateway com o modelo padrão de texto.
- Exigir resposta estruturada e validar todos os campos antes de devolvê-los ao app.
- Tratar indisponibilidade, recusa e resposta inválida com mensagens claras, preservando o texto digitado.
- Estender o formulário existente para aceitar uma sugestão preenchida, sem alterar as regras de impostos, pagamentos ou lançamentos.
- Adicionar testes das regras locais novas e verificar o fluxo completo na prévia com uma conta autenticada.
