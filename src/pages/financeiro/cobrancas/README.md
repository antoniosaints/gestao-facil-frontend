# Cobranças operacionais

Desktop e mobile usam a mesma política de exclusão em `chargeDeletionPolicy.ts`. A opção **Excluir** aceita cobranças canceladas/estornadas e links de checkout Mercado Pago pendentes, inclusive os registros legados `CCP_` e preferências `collector-uuid`. Um URL sozinho não identifica um checkout: PIX/boleto com ID numérico continuam exigindo cancelamento ou estorno; a exceção anterior de root para pendentes permanece. Cobranças efetivadas continuam bloqueadas para todos.

Registros legados `CCP_`/`CCL_` são reconhecidos pelo identificador mesmo quando `externalLink` não foi salvo. Nesse caso, a exclusão também limpa os vínculos restritivos; não depende de haver um botão **Visualizar**. Preferências `collector-uuid` continuam exigindo URL para identificação, e IDs numéricos de pagamento permanecem protegidos.

A exclusão de link pede confirmação, mantém as parcelas em aberto, mostra erros retornados pelo servidor e atualiza a listagem após o sucesso. O botão **Cancelar** não aparece para links, pois a operação de cancelamento existente exige um ID de pagamento real. A confirmação esclarece que excluir o registro local **não cancela o checkout já compartilhado no Mercado Pago**. Pagamentos posteriores a essa remoção podem exigir conciliação manual.

O backend revalida conta, usuário, status e natureza operacional. Remove transacionalmente os vínculos restritivos dos links antigos, sem apagar lançamentos, parcelas ou registrar baixa. Contrato e testes do serviço estão em `backend/app/services/README.md`.

Validação: `node node_modules/vitest/vitest.mjs run src/pages/financeiro/cobrancas/chargeDeletionPolicy.spec.ts src/pages/financeiro/cobrancas/tabela/Actions.spec.ts --maxWorkers=1`.

Prévia: `npm run qa:clientes`, URL `http://127.0.0.1:4196/?cobrancasQa=1#/cobrancas`. Apenas o DELETE do link fictício 802 é simulado em memória; recarregar restaura os dados. Não acessa o banco nem cancela pagamentos reais.
