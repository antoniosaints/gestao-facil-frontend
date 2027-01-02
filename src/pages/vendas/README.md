# Vendas e PDV

Excluir vendas individualmente ou em massa exige `AlertDialog`. O lote apresenta a quantidade elegível e as vendas faturadas ignoradas, conserva os IDs revisados e usa os endpoints existentes. Cancelar mantém a seleção e não envia remoções; os bloqueios de faturamento continuam ativos. A exclusão do lançamento financeiro vinculado também pede o mesmo alerta.

Estornar uma venda pela listagem desktop/mobile ou pelos detalhes exige confirmação em `AlertDialog`. O estorno em massa pede uma única confirmação, informa vendas faturadas elegíveis e as demais ignoradas e conserva os IDs apresentados mesmo que a seleção mude depois. Nenhuma requisição de estorno é enviada ao cancelar/Escape; a seleção permanece. A barra bloqueia operação repetida durante confirmação/envio e mantém o tratamento de sucesso parcial por venda. Essa confirmação usa os endpoints existentes, sem alterar regras de faturamento. Testes: `npx vitest run src/pages/vendas/ActionsVendas.spec.ts src/pages/vendas/Home/BulkActionsVendas.spec.ts --maxWorkers=1`.

As opções de Notas Fiscais ficam ocultas por padrão na listagem desktop e mobile, nos detalhes da venda e nos PDVs Básico e PRO. No frontend de homologação, a consulta de configuração fiscal exige o app ativo e permissão de administrador. O formulário compartilhado com Arena consulta essa configuração ao abrir uma nova venda. O PDV carrega sua operação sem aguardar a consulta fiscal.

O PDV Básico, o PDV PRO e o modal de faturamento permitem dividir o total de uma venda entre formas de pagamento. A soma precisa coincidir com o total da venda antes de finalizar.

No detalhe da venda, as formas usadas no pagamento dividido aparecem explicitamente (por exemplo, `PIX + Dinheiro`), sem substituir essa informação por `Outro`.

Quando uma das partes for crediário, o operador seleciona o cliente e configura parcelas somente para o saldo pendente. A entrada é registrada pelas outras formas informadas.

Na gestão financeira, o modal de efetivação já preenche o valor total da parcela. Ao alterar o valor para menos, o operador pode somente quitar a parcela com o valor real informado ou clicar em **Lançar restante** para escolher o vencimento e criar uma nova parcela para o saldo. Neste segundo caso, a parcela efetivada também é atualizada para o valor recebido, evitando que o total do lançamento seja duplicado. O modal de detalhes da venda também expõe as parcelas pendentes, permite recebê-las/pagá-las diretamente e mantém o atalho para abrir o lançamento financeiro completo.
