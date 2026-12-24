# Listagem financeira

A tabela desktop organiza as colunas em seleção, descrição, categoria, tipo, status, valor, vencimento, quitação e ações. Os IDs das colunas, visibilidade salva, links, badges e regras de valor/data são preservados.

`Home.vue` preserva a barra de **filtros rápidos no desktop e no mobile**. No desktop, `tabela/FiltrosTabela.vue` ocupa o slot `filters` do DataTable: período (todo/este mês/mês passado/personalizado), categoria, status, mais filtros e limpeza. Categoria usa `Select2Ajax` com pesquisa, recuperação do ID e limpeza, tanto na barra quanto no modal avançado; o endpoint pagina as opções. Esses controles reutilizam os mesmos filtros aplicados pelo painel avançado e pelos atalhos, preservam busca e demais critérios e reiniciam a paginação pelo fluxo compartilhado. No detalhe do cliente, a restrição de cliente continua fixa.

O rodapé usa explicitamente `pagination-align="center"` para mostrar a contagem à esquerda, a paginação numerada no centro e `tabela/ResumoPagina.vue` à direita. **Nesta página** soma receitas, despesas e saldo dos valores exibidos nas linhas atuais, em centavos. Trocar de página, buscar, filtrar ou alternar entre total/parcelas recalcula o resumo. É a soma da exibição (inclusive linhas ignoradas quando visíveis), não um agregado de todas as páginas nem um saldo de caixa. Durante carregamento/erro os valores são substituídos por traços para evitar totais antigos.

**Ordenação:** vencimento acompanha a primeira parcela do cronograma em aberto ou a última parcela quando quitado, ignorando a entrada de número zero. Quitação acompanha o pagamento dessa última parcela e permanece ausente enquanto houver parcelas do cronograma em aberto. Datas ausentes ficam ao final em ASC e DESC. Valor usa a soma das parcelas, incluindo entrada; categoria usa o nome; tipo e status usam ordem alfabética. As ordenações derivadas ranqueiam IDs e campos mínimos em lotes de até 500 antes de carregar os registros da página, com desempate por ID. Busca e filtros compõem o mesmo recorte.

Validação real isolada: `FINANCEIRO_QA_FILTROS=1 node --import tsx scripts/validateFinancialFilters.ts` no backend executa 44 cenários com dados sintéticos e reverte a transação inclusive no sucesso. A prévia `vite.financial-filters-qa.config.ts` conversa com `scripts/serveFinancialFiltersQa.ts` em uma conta sintética exclusiva, bloqueia gravações pela interface e inclui o detalhe da conta e controles de tema para QA. Ao encerrar, confirme a limpeza pelo identificador da execução, evitando usar um relatório antigo como evidência.

O componente compartilhado mantém cores e componentes shadcn existentes. Não há nova dependência, endpoint ou migração.

Validação: `node node_modules/vitest/vitest.mjs run src/components/tabela/DataTable.spec.ts src/components/tabela/DataTableFeedback.spec.ts src/composables/useServerTable.spec.ts src/pages/financeiro/lancamentos/Home.spec.ts src/pages/financeiro/lancamentos/tabela/ResumoPagina.spec.ts src/pages/financeiro/lancamentos/tabela/valorExibido.spec.ts src/pages/financeiro/lancamentos/tabela/dateColumns.spec.ts --maxWorkers=1`.

Prévia isolada: `npm run qa:clientes`, rota `http://127.0.0.1:4196/#/financeiro`, com lançamentos fictícios, filtros combináveis e duas páginas. O adapter bloqueia gravações e não acessa dados reais.

## Detalhes do lançamento

`Detalhes.vue` organiza o resumo financeiro em uma única faixa com divisores: total lançado, recebido/pago, a receber/pagar e vencido. Valores usam maior destaque tipográfico; rótulos e informações auxiliares têm peso normal. O vencido é parte do valor em aberto, não uma quantia adicional. Os totais refletem as parcelas vinculadas ao lançamento; não representam saldo da conta financeira. O antigo cálculo `recebido - pendente` e o **Panorama rápido** foram removidos: R$ 70 recebidos e R$ 140 pendentes são apresentados separadamente, sem produzir um saldo fictício de -R$ 70.

Dados cadastrais, classificação e desconto ficam em **Dados do lançamento**, sem cards internos nem repetição da descrição do cabeçalho. Recorrência e parcelas usam divisores sutis. Verde identifica quitação, amarelo pendências, vermelho atraso e a cor primária identifica ações. A próxima pendência considera a menor data de vencimento entre parcelas em aberto, inclusive saldos com numeração posterior. O texto **Vencida desde** aparece somente para parcelas em aberto com dia anterior ao atual em Brasília; hoje e datas futuras usam **Vence em**, e parcelas pagas mostram **Vencimento**.

**Encerrar recorrência** fica no menu **Mais ações da recorrência**, disponível também no mobile, e mantém a confirmação antes da alteração. Gerar próxima ocorrência, pausar/retomar, editar, seleção em lote, cobrança e efetivação continuam nos fluxos existentes.

Validação: `node node_modules/vitest/vitest.mjs run src/pages/financeiro/lancamentos/Detalhes.spec.ts src/composables/useParcelasSelecao.spec.ts --maxWorkers=1`. A prévia isolada oferece `#/financeiro/detalhes?id=70` (receita parcial e vencida), `?id=71` (despesa com vencimentos futuros) e `?id=72` (receita quitada). Usa dados fictícios e bloqueia alterações; não valida persistência financeira.
