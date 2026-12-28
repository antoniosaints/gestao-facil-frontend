# Caixinhas e cartões de crédito

Os indicadores no topo de `Caixinhas.vue` e `Cartoes.vue` reutilizam `CompactMetricRow` e `CompactMetricCard`, os mesmos componentes visuais usados pelo resumo de Lançamentos. Mantêm densidade, tipografia, temas e rolagem horizontal no mobile. Os pequenos gráficos mostram distribuições dos dados carregados, não séries históricas.

Em **Caixinhas**, os cards mostram:

- **Total guardado**: soma do saldo de todas as caixinhas, incluindo arquivadas, preservando o resumo anterior.
- **Caixinhas ativas**: quantidade ativa, com a quantidade arquivada na descrição.
- **Metas alcançadas**: metas atingidas dentre as caixinhas ativas que possuem meta positiva.
- **Lembretes pendentes**: caixinhas ativas cujo lembrete está pendente. O aviso de que depósitos exigem confirmação continua visível abaixo dos indicadores.

Em **Cartões de crédito**, os cards mostram:

- **Faturas vigentes**: saldo da primeira fatura pendente de cada cartão ativo, usando `faturaVigenteDoCartao` e `saldoDaFatura`; preserva o resumo anterior, desconta pagamentos parciais e não soma faturas futuras novamente.
- **Cartões ativos**: quantidade ativa, com a quantidade arquivada na descrição.
- **Limite total** e **Limite disponível**: soma dos respectivos campos dos cartões ativos. A orientação sobre vínculo de despesas continua abaixo dos indicadores.

Os controles **Mostrar arquivadas** e **Mostrar arquivados** usam o `Switch` compartilhado, com `Label` associado a um ID exclusivo. Mantêm o estado inicial desligado, a integração com a limpeza/contagem de filtros e o comportamento da busca. Busca e arquivados alteram os itens exibidos; os indicadores mantêm os totais gerais do seu escopo, como em Lançamentos. O carregamento inicial mostra skeletons; erro sem resposta válida mostra traços; uma coleção vazia carregada com sucesso mostra zero. Atualizações preservam a última resposta válida.

Os resumos usam as respostas já carregadas de caixinhas/cartões. As operações de cadastro, movimentação, pagamento e vínculo continuam nos componentes existentes.

Validação: `node node_modules/vitest/vitest.mjs run src/pages/financeiro/planejamento/Planejamento.spec.ts --maxWorkers=1`. Os testes cobrem os switches, associação dos rótulos, totais com arquivados, busca, saldo parcial da fatura vigente, limites, carregamento/erro/vazio e os fluxos de formulário/pagamento existentes.
