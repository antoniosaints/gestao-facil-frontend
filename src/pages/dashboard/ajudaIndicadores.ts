import { ajudaFinanceira } from '@/components/dashboard/ajudaFinanceira'

const saldoHistorico = 'Saldo inicial das contas operacionais somado às receitas recebidas e descontado das despesas pagas no histórico. Reservas de caixinhas, controles de cartões e contas ignoradas ficam fora deste saldo.'

export const ajudaDashboard: Readonly<Record<string, string>> = {
  'kpi:faturamento': 'Soma o valor das vendas faturadas ou finalizadas no período selecionado.',
  'kpi:ticket-medio': 'Divide o faturamento pela quantidade de vendas faturadas ou finalizadas no período selecionado.',
  'kpi:saldo-financeiro': 'Saldo inicial das contas operacionais mais as entradas e saídas efetivadas no histórico. Exclui caixinhas, controles de cartão e contas ignoradas. A previsão soma receitas pendentes e desconta despesas pendentes com vencimento até o fim do mês atual, incluindo atrasadas.',
  'kpi:clientes': 'Quantidade total de clientes cadastrados na empresa, considerando toda a base.',
  'kpi:catalogo': 'Mostra quantos produtos base, variantes e categorias existem no catálogo atual.',
  'kpi:estoque-critico': 'Conta itens com controle de estoque que estão abaixo ou no limite mínimo cadastrado. O detalhe abaixo separa os itens sem estoque.',
  'kpi:servicos-em-aberto': 'Soma as ordens com status Aberta ou Em andamento no resumo atual de Serviços.',
  'kpi:pendencias-financeiras': 'Soma receitas e despesas em parcelas abertas de todo o histórico. O valor pago exibido abaixo é um total separado.',
  'kpi:caixas-abertos': 'Conta os caixas abertos agora. O saldo esperado reúne os caixas abertos e o tempo indica há quanto tempo o mais antigo está aberto.',
  'kpi:fila-atendimento': 'Conta as conversas que aguardam atendimento agora. O detalhe mostra o maior tempo de espera e quantas conversas já estão em atendimento.',
  'kpi:contratos-ativos': 'Conta os contratos ativos no momento. Para quem tem acesso financeiro, o detalhe mostra a receita mensal recorrente estimada.',
  'kpi:pedidos-loja': 'Conta os pedidos da Loja Virtual no período selecionado. O detalhe mostra quantos aguardam ação e o faturamento da loja no intervalo.',
  metas: 'Compara o resultado acumulado com o objetivo de cada meta. O período e a unidade dependem da configuração daquela meta.',
  alerts: 'Reúne os alertas dos módulos disponíveis para esta conta. Use os links do card para abrir a área que precisa de atenção.',
  trend: 'Compara o faturamento do mês atual com o do mês anterior. Os totais de vendas no detalhe seguem o período selecionado no painel.',
  'summary:vendas': 'Reúne a quantidade de vendas, as faturadas ou finalizadas e o total informado pelo resumo de Vendas no período selecionado.',
  'summary:financeiro': saldoHistorico,
  'summary:produtos': 'Mostra a quantidade de produtos base, os itens em estoque baixo e o valor estimado do estoque atual.',
  'summary:servicos': 'Reúne os antigos resumos de Serviços. O total em aberto soma ordens abertas e em andamento; abaixo ficam as contagens separadas de abertas, em andamento e faturadas. O botão abre a listagem de ordens de serviço.',
  'chart:vendas-mensais': 'Compara o valor em reais e a quantidade de vendas por mês. Cada série tem sua própria escala.',
  'chart:saldo-mensal': 'Resultado de receitas menos despesas de parcelas pagas, pelo valor pago quando informado e agrupadas no mês de vencimento. Abrange os meses completos do filtro, sem saldo inicial ou acumulação. A comparação usa a mesma quantidade de meses imediatamente anteriores. Pagamentos podem ocorrer fora do mês de vencimento. Ignorados, contas fora dos cálculos e controles internos de caixinhas/cartões ficam fora. Os rótulos nas barras mostram o resultado de cada mês; a legenda permite selecionar séries. Não corresponde ao saldo disponível em conta.',
  'chart:ticket-medio-mensal': 'Mostra o faturamento médio por venda em cada mês do intervalo selecionado.',
  'chart:top-produtos': 'Ordena os produtos pela quantidade de unidades vendidas no período. O comprimento da barra usa como referência o item mais vendido.',
  'chart:financeiro-evolucao-saldo': ajudaFinanceira.evolucao,
  'financeiro:assinaturas-a-pagar': ajudaFinanceira.assinaturas,
  'financeiro:resumo-contas': ajudaFinanceira.contas,
  'financeiro:participacao-contas': 'Usa a mesma consulta e as mesmas exclusões do Saldo financeiro: saldo inicial operacional e pagamentos efetivados até hoje, pelo valor pago, independente do filtro de período. Inclui um item para valores sem conta identificada. Percentuais usam o valor absoluto de cada saldo dividido pela soma absoluta; negativos aparecem à esquerda, sem fatias de pizza ou percentuais sobre saldo líquido zero. O total continua sendo a soma com sinais.',
}
