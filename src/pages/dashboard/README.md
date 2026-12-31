# Dashboard

## Ocultação de valores

O botão de olho no cabeçalho e nos painéis alterna o estado compartilhado de `utils/monetaryVisibility.ts` durante a sessão. Os formatadores de apresentação substituem valores por `R$ ••••`, incluindo textos já formatados pela API, tabelas, títulos e tooltips. Quantidades e percentuais continuam visíveis. Os formatadores originais permanecem disponíveis para cálculos, edição e exportação.

Os gráficos recebem `monetary` para séries exclusivamente monetárias ou uma lista de eixos (`['y1']`, por exemplo) em gráficos mistos. `useLowColorChart` recria a instância ao alternar a visibilidade e adapta os rótulos sem alterar as séries numéricas. Plugins que desenham valores diretamente no canvas também usam o formatador de apresentação.

Em Metas, o olho no topo alterna todas as metas monetárias da listagem. Cada card ainda permite uma escolha individual, mantida durante a navegação. Alternar o controle geral dos painéis redefine essas escolhas para acompanhar o estado global.

## Saldo mensal

`SaldoMensalCard.vue` mantém o widget `chart:saldo-mensal`, sua personalização e a base existente: receitas menos despesas de **parcelas pagas**, usando `valorPago ?? valor`, agrupadas pelo **mês de vencimento**, sem saldo inicial ou acumulação. Os meses completos abrangidos pelo filtro entram no cálculo, inclusive nos presets de dias. Pagamentos podem ter ocorrido fora do mês de vencimento. As exclusões existentes de ignorados, contas fora dos cálculos e origens internas `CARTAO`/`CAIXINHA` permanecem.

A Dashboard pede `GET /lancamentos/graficos/saldo-mensal?inicio=...&fim=...&detalhar=true`. O detalhamento inclui receitas, despesas, saldo e contagens por mês, totais do período e a mesma quantidade de meses imediatamente anteriores. A comparação não mistura um mês com um trimestre nem cria variações percentuais quando a base anterior é zero.

O card tem foco no gráfico: barras de receitas e despesas e linha de saldo. Rótulos locais mostram os valores do saldo nos pontos sem depender do tooltip; receitas/despesas e o contexto de cada mês aparecem no tooltip. A legenda permite ocultar séries. Não há blocos grandes de indicadores, rodapé explicativo ou tabela visível. O subtítulo resume a base e o botão de ajuda guarda a explicação completa. Uma tabela somente para leitores de tela conserva todos os valores; fica dentro de um wrapper visualmente oculto para não criar overflow no celular.

A área do gráfico tem 256 px de altura, sem esticar o card para acompanhar widgets mais altos na mesma linha. Intervalos longos rolam horizontalmente dentro do gráfico. O componente compartilha tema, modo baixa cor e movimento reduzido dos gráficos existentes. O plugin `monthlyResultLabels` não atua nas outras instâncias de `BarChart`.

## Participação por conta

`ParticipacaoContasCard.vue`, widget `financeiro:participacao-contas`, é visível por padrão para quem possui o módulo e a permissão de painel financeiro. A resposta de `resumoTotal(true)` fornece **o Saldo financeiro e sua composição na mesma consulta**. Não usa a listagem de contas, o saldo mensal por vencimento nem os totais do painel legado para recalcular o saldo atual.

Base: saldo inicial das contas operacionais incluídas nos cálculos mais receitas e menos despesas efetivadas até o fim de hoje em Brasília, pelo valor pago quando informado. O histórico independe do filtro de período da Dashboard. Reservas de caixinhas, contas de controle de cartão, contas ignoradas, lançamentos/parcelas ignorados e baixas legadas duplicadas ficam fora conforme a política operacional existente; o lado operacional de depósitos, saques e pagamentos continua afetando o disponível.

Cada conta mostra valor com sinal e participação sobre a **soma dos valores absolutos**. As barras têm zero ao centro e uma escala simétrica por valor: negativos à esquerda, positivos à direita. O total mantém a soma algébrica. Com total líquido zero por compensação, os pesos absolutos continuam explícitos; com todos os saldos zerados, os percentuais ficam indisponíveis e as barras vazias. Divergência de conciliação bloqueia os percentuais. Valores sem conta identificada e eventual diferença de arredondamento aparecem como itens nomeados, preservando a soma. Contas identificadas continuam com link para seus detalhes.

Os widgets respeitam visibilidade de módulos, permissão de painel, layout salvo e os estados de falha parcial de `useDashboardRequests`. A composição compartilha a fonte `financeiro` com o KPI; a análise mensal usa `saldoMensal`. Falha não é convertida em zero e a nova tentativa consulta somente as fontes necessárias.

## Assinaturas a pagar e resumo de contas

**Assinaturas a pagar** mantém `totalPrevistoPeriodo` e apresenta `totalVencido` em destaque separado. O previsto segue o próximo vencimento no período selecionado. O vencido inclui todas as assinaturas ativas com vencimento anterior a hoje em Brasília, inclusive fora do período e além dos cinco itens da prévia. Os valores podem se sobrepor e não devem ser somados; a ajuda informa essa base. O backend calcula o total vencido antes de limitar a lista e também fornece `quantidadeVencidas`. Sem esse campo em uma resposta legada, a UI mostra indisponibilidade, sem inferir o total a partir da prévia truncada.

**Resumo por conta financeira** destaca saldo atual e saldo previsto lado a lado, com valores maiores e sinais preservados. A receber/a pagar passam a ser informações secundárias. A fonte e os cálculos existentes de `/lancamentos/dashboard/visao-geral` permanecem; contas ignoradas continuam com seus valores individuais e indicação de exclusão dos totais gerais. O card inteiro de cada conta mantém o acesso aos detalhes.

## Resumo único de Serviços

O widget `summary:servicos` reúne o antigo KPI `kpi:servicos-em-aberto` e o resumo de Serviços. Exibe o total em aberto (`qtdAberta + qtdAndamento`), as contagens individuais de abertas, em andamento e faturadas, e o botão **Ver ordens de serviço** para `/servicos/os`. Reutiliza a única consulta de Serviços existente e respeita a visibilidade do módulo e o tratamento de falha parcial. O card tem altura própria, sem esticar para acompanhar vizinhos maiores.

Layouts antigos são conciliados durante a leitura, sem migration de banco: se qualquer um dos dois widgets anteriores estava visível, o resumo único permanece visível; se ambos estavam ocultos, continua oculto. Usa a primeira posição visível anterior e preserva a largura do resumo visível ou, se ele estava oculto, a do KPI. Novas gravações de layout usam somente o identificador unificado. A personalização não oferece os dois cards duplicados.

## Validação

Frontend: `node node_modules/vitest/vitest.mjs run src/pages/dashboard/Dashboard.spec.ts src/pages/dashboard/FinancialCards.spec.ts --maxWorkers=1`.

Backend: `node --import tsx --test app/controllers/financeiro/saldoDashboard.test.ts app/services/financeiro/saldoMensalPolicy.test.ts app/services/financeiro/saldoOperacionalService.test.ts` a partir de `backend/`.

Os testes de `Dashboard.spec.ts` também cobrem os totais separados, valores/pendências por conta, contagens e link de Serviços, além da conciliação de layouts antigos. Regressões do painel e do total vencido: `node --import tsx --test --test-force-exit app/controllers/financeiro/dashboard.test.ts` em `backend/`; o cenário inclui sete vencidas com uma prévia de cinco e um período que abrange somente duas delas.

Prévia sem banco: `npm run qa:clientes`, rota `http://127.0.0.1:4196/#/dashboard-financeiro`. O fixture local restringe essa prévia ao módulo financeiro e aos três widgets relacionados, com gravações desativadas. `?saldoQa=zero#/dashboard-financeiro` mostra compensação, `?saldoQa=zerado#/dashboard-financeiro` mostra contas zeradas e `?saldoQa=negativo#/dashboard-financeiro` mostra todas negativas. A rota mantém controles de tema e baixa cor.

`http://127.0.0.1:4196/?resumosQa=1#/dashboard-financeiro` habilita a prévia específica de Assinaturas a pagar, Resumo por conta financeira e Serviços, incluindo valores negativos e conta ignorada. Somente nessa prévia os módulos Financeiro/Serviços e esses três widgets ficam ativos; os demais cenários preservam a configuração anterior.
