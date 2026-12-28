# Contas financeiras

## Listagem e indicadores

`Home.vue` usa `CompactMetricRow` e `CompactMetricCard`, os mesmos componentes dos indicadores de Lançamentos, Caixinhas e Cartões de crédito. O resumo aparece no desktop e no celular, com tipografia/altura compartilhadas e rolagem horizontal dos cards em telas estreitas.

- **Saldo atual**: soma dos saldos atuais retornados pelo servidor para as contas incluídas nos cálculos gerais.
- **Saldo previsto**: soma das previsões dessas mesmas contas para o mês selecionado; cada previsão é o saldo atual mais as receitas em aberto menos as despesas em aberto com vencimento nesse mês.
- **Saldo inicial**: soma dos saldos iniciais dessas mesmas contas.
- **Contas cadastradas**: quantidade de todas as contas operacionais carregadas, incluindo as ignoradas.
- **Fora dos cálculos**: quantidade de contas com `ignorarNosCalculos=true`, cujos saldos não entram nos indicadores monetários.

O resumo reutiliza a resposta integral existente de `/lancamentos/contas`, que já restringe a finalidade a `OPERACIONAL`; não depende da página da tabela nem da busca mobile. Agrega valores em centavos, preserva saldos negativos e usa o saldo inicial quando uma resposta não fornece saldo atual, como na listagem anterior. Os gráficos pequenos mostram contagens por situação, não histórico ou movimentações recalculadas no navegador.

O carregamento inicial exibe skeletons. Sem resposta válida os valores ficam indisponíveis; uma lista vazia carregada com sucesso mostra zero. Salvar uma conta ou receber a atualização financeira recarrega os indicadores pelo fluxo existente; falha ao atualizar mantém a última resposta válida. Os cálculos individuais de saldo, a tabela, os filtros e as ações de contas continuam nos fluxos atuais.

### Previsão mensal

`PrevisaoMes.vue` reutiliza `Calendarpicker` em modo mensal (`yyyy-MM`), ao lado da busca na tabela e na listagem mobile. Ao entrar na tela, inicia no mês atual de Brasília. Alterar o mês recarrega `/lancamentos/contas?previsaoMes=AAAA-MM` e a tabela paginada com a mesma referência. A referência não é removida ao limpar a busca; busca, paginação e ordenação não limitam os totais dos cards.

A coluna **Saldo previsto** é ordenável no servidor antes da paginação e mantém as linhas compactas. Ao passar o mouse pelo valor, mostra a referência e os totais a receber/a pagar usados no cálculo; no celular esses totais aparecem no card da conta. O saldo individual é exibido mesmo em contas fora dos cálculos, mas fica excluído do total do resumo.

A previsão considera apenas parcelas já cadastradas e não quitadas, incluindo vencidas do próprio mês; não acumula pendências de outros meses, não gera recorrências nem altera lançamentos ou o saldo atual. É uma projeção sobre o saldo atual, inclusive ao escolher um mês passado, e não uma reconstrução histórica do saldo. Datas e limites mensais são calculados no backend em Brasília. Parcelas/lançamentos ignorados e baixas legadas de cartão são excluídos. A conta da parcela prevalece sobre a conta do lançamento.

Respostas antigas são descartadas ao alternar meses rapidamente. Enquanto a nova referência não possui resposta válida, sua previsão fica indisponível (`—`), inclusive se houver erro; valores válidos do saldo atual podem permanecer. A tabela oferece nova tentativa pelo tratamento compartilhado de erro.

Validação da listagem: `node node_modules/vitest/vitest.mjs run src/pages/financeiro/contas/Home.spec.ts --maxWorkers=1`. Os cenários cobrem desktop/mobile, busca, contas ignoradas, centavos, saldo negativo, atualização, falha, carregamento e lista vazia.

## Detalhes da conta financeira

`Detalhes.vue` segue o perfil de cliente: cabeçalho com ícone e ondas na cor do tema, ações de atualização/edição e abas **Resumo** e **Movimentações** dentro do card. As ações **Ajustar saldo** e **Transferir entre contas** ficam junto das abas, abrem os modais existentes e respeitam a permissão de edição. A alteração da participação nos cálculos continua exclusiva do suporte.

A lateral mostra identificação, saldo inicial, participação nos cálculos e pendências do período. A partir de 1536 px ocupa uma coluna de 300 px; abaixo disso acompanha o conteúdo, com dois cards lado a lado a partir de `md`. Os filtros de período por vencimento, tipo e status atendem às duas abas e ficam em um modal compacto, inclusive no celular. O rascunho só passa a valer em **Aplicar filtros**; cancelar preserva os critérios anteriores. O botão mostra o contador no canto e **Limpar filtros** fica ao lado. A tabela não possui outro card com borda e padding em volta, seguindo as listagens embutidas do cliente. Alterações por modal atualizam a conta sem trocar a aba ou descartar critérios. Trocar o ID da rota reinicia a aba e fecha os modais da conta.

`partials/ContaFinanceiraResumo.vue` usa os agregados existentes de `/lancamentos/contas/:id/detalhes`. O **Saldo atual** considera toda a conta; saldo previsto, entradas/saídas, situações e pendências respeitam o período e filtros da consulta. O comparativo exibe previsto versus realizado; o gráfico de situações mostra quantidades de parcelas. Não se apresenta histórico mensal inexistente nem se recalcula o saldo no navegador. Os gráficos compartilham temas, modo baixa cor e movimento reduzido com os demais painéis; valores do comparativo também estão em tabela textual.

Validação: `node node_modules/vitest/vitest.mjs run src/pages/financeiro/contas/Detalhes.spec.ts src/pages/financeiro/contas/partials/ContaFinanceiraResumo.spec.ts src/pages/financeiro/contas/ModalConta.spec.ts src/pages/financeiro/contas/ModalAjusteSaldoConta.spec.ts --maxWorkers=1`.

Prévia visual sem backend: `npm run qa:clientes`, rota `http://127.0.0.1:4196/#/financeiro/contas/7`. O fixture local em `qa/clientes/accountFixture.ts` permite comparar com o perfil do cliente, alternar temas e validar filtros e abas com quatro movimentações fictícias. Gravações ficam desativadas.
