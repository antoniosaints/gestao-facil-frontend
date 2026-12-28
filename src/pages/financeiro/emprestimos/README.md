# Empréstimos

## Indicadores e listagem

`Home.vue` usa os mesmos `CompactMetricRow` e `CompactMetricCard` de Lançamentos, com altura/temas compartilhados e rolagem horizontal dos cards no celular. O resumo vem de `GET /emprestimos/resumo`, em centavos:

- **Total emprestado**: principal original dos contratos encontrados, com a quantidade de empréstimos.
- **Recebido**: valor efetivamente registrado nas parcelas recebidas, com a quantidade de parcelas recebidas; respeita o valor real de antecipações e encargos.
- **A receber**: principal mais juros contratuais menos descontos fixos das parcelas ainda não recebidas, com a quantidade de parcelas abertas.
- **Em atraso**: o mesmo valor nominal das parcelas abertas vencidas antes de hoje em Brasília, com sua quantidade. Parcelas que vencem hoje ainda não são vencidas.

Os dois últimos valores não incluem a cotação variável de multa, juros de mora ou desconto por antecipação. Pagamentos em análise continuam em aberto até sua confirmação. Os pequenos gráficos mostram contagens de parcelas, não histórico financeiro.

Resumo e tabela compartilham busca por cliente/número, situação e período de vencimento. Os indicadores abrangem todos os contratos filtrados, sem depender da página atual. Assim como na tabela, o período seleciona contratos com pelo menos uma parcela no intervalo; o resumo desses contratos considera seu cronograma completo. A busca usa debounce de 300 ms. O rascunho do modal de filtros só altera os resultados após **Aplicar filtros**.

`useViewRequest` controla carregamento, indisponibilidade, respostas concorrentes e desmontagem. O primeiro carregamento apresenta skeletons; sem resposta válida os valores ficam `—`; uma resposta vazia válida mostra zero. Falha ao atualizar mantém a última resposta com aviso explícito e **Tentar novamente**. Cadastro, alterações do detalhe, atualização manual e `financeiro:updated` recarregam tabela e indicadores.

## Abertura dos detalhes

A `DataTable` recebe a ação opcional `rowAction`. Clicar numa célula comum, ou focar a linha e pressionar Enter/Espaço, abre o detalhe existente do empréstimo correspondente. O botão **Detalhes** continua disponível. O nome do cliente usa `EntityLink`, preservando o acesso ao perfil do cliente sem abrir o empréstimo; links, botões e outros controles internos não disparam a ação da linha. O acesso direto por `?emprestimo=ID` mantém o fluxo existente.

## Validação

`node node_modules/vitest/vitest.mjs run src/pages/financeiro/emprestimos/Home.spec.ts src/components/tabela/DataTable.spec.ts --maxWorkers=1` cobre indicadores, busca/filtros, erro/zero, nova tentativa, abertura por linha/teclado, exceção do cliente e compatibilidade de tabelas sem ação.

Prévia visual com dados sintéticos: `npm run qa:clientes`, rota `http://127.0.0.1:4196/#/financeiro/emprestimos`. `qa/clientes/emprestimoFixture.ts` fornece três contratos e os resumos/detalhes correspondentes. A prévia usa os componentes reais, permite trocar o tema e bloqueia gravações; o destino de link público é apenas um placeholder.
