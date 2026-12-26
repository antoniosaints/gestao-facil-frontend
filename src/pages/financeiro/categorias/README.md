# Categorias financeiras

No desktop, a busca (inclusive por ID, como `#53`) e **Limpar filtros** ficam no mesmo grupo horizontal. O campo pode reduzir de largura e as demais ações podem mudar de linha, sem separar a limpeza da busca nem criar rolagem horizontal. No celular, a busca continua no modal e a limpeza permanece disponível na barra inferior.

O botão **Detalhes** de cada linha abre `ModalDetalhesCategoria.vue` no desktop e no celular. O resumo começa no ano atual e inclui todas as subcategorias. É possível escolher outro ano ou restringir à categoria selecionada em **Atualizar resumo**.

O gráfico e a tabela exibem os 12 meses, com meses sem movimento preenchidos com zero. Entradas e saídas realizadas usam a data de pagamento e o valor efetivamente pago (com fallback para o valor da parcela nos registros antigos). Pagamentos parciais entram uma vez no realizado; apenas o saldo restante entra nas pendências, pelo mês de vencimento. Atraso significa vencimento anterior ao dia atual de Brasília.

O resultado do período é recebido menos pago. O resultado previsto soma a receber e desconta a pagar, considerando vencimentos no ano selecionado. Não inclui saldo inicial de contas. O comparativo mostra a participação da categoria nas entradas e saídas do financeiro geral da conta, usando o mesmo ano e as mesmas exclusões. Parcelas, lançamentos e contas ignorados, contas de controle e movimentações técnicas de planejamento ficam fora dos totais.

Endpoint: `GET /lancamentos/categorias/:id/detalhes?ano=2026&incluirSubcategorias=true`. Exige permissão de consulta financeira e valida a categoria na conta autenticada antes de buscar valores. Não modifica categorias nem lançamentos.
