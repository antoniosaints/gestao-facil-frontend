# Inadimplência

**Cobrar / PDF** abre as ações sem depender do app WhatsApp. O modal começa nas parcelas atrasadas do lançamento; o operador pode selecionar outras parcelas, todas em aberto ou as receitas de todo o cliente. Cada cobrança aceita até 500 parcelas, com valores recalculados no servidor.

- **Gerar PIX Mercado Pago** cria uma cobrança para a seleção exata. O app precisa estar ativo/configurado e a conta deve permitir criar cobranças. Repetir a tentativa usa a mesma chave; reabrir a mesma seleção recupera o PIX ativo. O webhook já existente confirma o pagamento e efetiva as parcelas vinculadas.
- **Gerar PIX manual** usa a chave salva nas configurações e exige conferência manual antes da baixa.
- **Gerar PDF** permite escolher entre nenhum pagamento, PIX manual ou o PIX do gateway gerado para a seleção. O backend valida chave, parcelas, valores e vigência antes da exportação.
- **Copiar mensagem pronta** substitui as variáveis do template e pode acrescentar o PIX gerado. Copiar não envia mensagens nem salva alterações no template configurado.

Os editores compartilham `VariaveisMensagem.vue`, com descrição de todas as variáveis. `{totalAtrasado}` é o saldo vencido das receitas do cliente, descontando baixas parciais. `{totalPago}` soma os recebimentos, inclusive parciais. Esses totais excluem parcelas, lançamentos e contas financeiras ignorados nos cálculos. `{cpfCliente}` mostra o CPF/CNPJ cadastrado ou fica vazio. Os totais são do cliente inteiro, independentemente das parcelas selecionadas. `{valor}`, nas ações rápidas, corresponde somente à seleção.

As três novas variáveis também são preenchidas no envio imediato e nos lembretes automáticos. As ações de PIX e PDF reutilizam os vínculos de `CobrancaClienteSelecao` e `CobrancaClienteParcela`; não exigem novas tabelas.
