# Cobranças operacionais

A tabela mostra **Origem vinculada**, preservando a observação em sua própria coluna. Os cards mobile usam os mesmos atalhos em `OrigensCobranca.vue`. O backend carrega os vínculos em lote para desktop e mobile: lançamentos das parcelas, vendas, OS, empréstimos relacionados ao lançamento, contratos, reservas (incluindo Arena), pedidos da loja e do restaurante. Cobranças de várias parcelas mostram todos os lançamentos distintos, sem repetir uma origem; depois dos três primeiros, os demais ficam em uma lista expansível.

Os atalhos usam `EntityLink`, respeitando as permissões e os apps ativos. Sem vínculo, o sistema mostra **Sem vínculo**. O ID de uma parcela nunca é usado como ID do lançamento. As telas com detalhes em modal recebem a origem pela URL e consultam o registro pelo ID, mesmo quando ele não está na página ou no filtro atual da listagem.

Desktop e mobile usam a mesma política de exclusão em `chargeDeletionPolicy.ts`. A opção **Excluir** aceita cobranças canceladas/estornadas e links de checkout Mercado Pago pendentes, inclusive os registros legados `CCP_` e preferências `collector-uuid`. Um URL sozinho não identifica um checkout: PIX/boleto com ID numérico continuam exigindo cancelamento ou estorno; a exceção anterior de root para pendentes permanece. Cobranças efetivadas continuam bloqueadas para todos.

Registros legados `CCP_`/`CCL_` são reconhecidos pelo identificador mesmo quando `externalLink` não foi salvo. Nesse caso, a exclusão também limpa os vínculos restritivos; não depende de haver um botão **Visualizar**. Preferências `collector-uuid` continuam exigindo URL para identificação, e IDs numéricos de pagamento permanecem protegidos.

A exclusão de link pede confirmação, mantém as parcelas em aberto, mostra erros retornados pelo servidor e atualiza a listagem após o sucesso. O botão **Cancelar** não aparece para links, pois a operação de cancelamento existente exige um ID de pagamento real. A confirmação esclarece que excluir o registro local **não cancela o checkout já compartilhado no Mercado Pago**. Pagamentos posteriores a essa remoção podem exigir conciliação manual.

O backend revalida conta, usuário, status e natureza operacional. Em toda exclusão permitida, inclusive cobranças canceladas/estornadas com ID numérico de pagamento, verifica se há parcelas liquidadas e remove transacionalmente as reservas e vínculos restritivos da cobrança antes do registro local. Isso evita a mensagem de chave estrangeira inválida quando o checkout já foi convertido em pagamento. Não apaga lançamentos ou parcelas, não registra baixa e bloqueia vínculos liquidados. Contrato e testes do serviço estão em `backend/app/services/README.md`.

Validação: `node node_modules/vitest/vitest.mjs run src/pages/financeiro/cobrancas/chargeDeletionPolicy.spec.ts src/pages/financeiro/cobrancas/tabela/Actions.spec.ts --maxWorkers=1`.

Prévia: `npm run qa:clientes`, URL `http://127.0.0.1:4196/?cobrancasQa=1#/cobrancas`. Apenas o DELETE do link fictício 802 é simulado em memória; recarregar restaura os dados. Não acessa o banco nem cancela pagamentos reais.

Cobranças avulsas criadas no perfil passam a salvar `clienteId`. Na ausência de outra origem, a coluna **Origem vinculada** mostra o cliente e abre sua aba de cobranças. O formulário mantém cliente e gateway em **Gerar outra** e converte o valor monetário com o parser comum. A API requer a migration `20261224180000_cobranca_vinculo_cliente`, documentada em `api/docs/cobranca-vinculo-cliente.md`.
