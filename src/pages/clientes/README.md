# Clientes e fornecedores

A listagem mostra seis cards compactos acima da tabela: cadastros totais, clientes, fornecedores, ativos, inativos e bloqueados. O resumo usa `/clientes/indicadores/listagem`, com agregação de toda a empresa no backend, independente da busca e da paginação. Cards de tipo e situação aplicam filtros combináveis; clicar novamente remove apenas o critério daquele card. A limpeza também fica disponível no celular. Atualizar, criar, editar e excluir recarrega os indicadores. Os minigráficos representam a distribuição atual por tipo ou situação, com suporte aos temas e ao modo baixa cor.

A listagem desktop mantém TanStack/DataTable e inclui a coluna **Score**, que pode ser ocultada no seletor de colunas. O mesmo indicador aparece nos cards mobile. `partials/ClienteScore.vue` mostra um medidor de 0 a 100, somente leitura: hover, foco ou toque exibem total a receber, saldo vencido e informações do histórico. Score ausente fica indisponível; **50 / Sem histórico** significa ausência de pagamentos ou atrasos avaliáveis. O cabeçalho **Score** oferece **Crescente (ASC)** (menor para maior), **Decrescente (DESC)** (maior para menor) e remoção da ordenação. A API ordena todos os clientes filtrados antes da paginação, com desempate pelo ID crescente. Trocar a direção volta à primeira página e preserva busca/filtros.

Na tabela desktop, o medidor usa a variante `compact` para reduzir o espaçamento vertical, a barra e o marcador, mantendo o rótulo, a pontuação e o tooltip. Cards mobile preservam o tamanho padrão; o detalhe usa seu próprio velocímetro.

`DetalhesCliente.vue` mantém as abas operacionais e usa o perfil em duas áreas inspirado no modelo visual do produto:

- cabeçalho com avatar quadrado, identificação, situação, contato e ondas decorativas na cor principal da conta;
- área principal com abas e quatro indicadores financeiros compactos (a receber/pagar no mês, total a receber e atraso);
- gráfico dos compromissos dos últimos seis meses ao lado do `partials/ClienteScoreGauge.vue`, um velocímetro acessível e somente leitura de 0 a 100, com faixa, pontualidade, explicação e tooltip financeiro;
- seção **Pagamentos e próximos vencimentos**, inicialmente recolhida: ao expandir, monta o gráfico de caixa e até cinco parcelas abertas, com alternativa textual e estados vazios;
- `partials/ClientePerfilSidebar.vue` com dados cadastrais, edição e resumo de vendas/compras, ordens, lucro e saldo pendente. Endereço e observações ficam em **Mais informações**. O resumo usa compras para fornecedores e vendas para clientes.

A lateral continua disponível ao trocar de aba. A partir de 1536 px (`2xl`), ocupa uma coluna de 300 px à direita; em larguras menores, acompanha o conteúdo abaixo do painel, com dois cards lado a lado a partir de `md` e uma coluna no mobile. As cores seguem os tokens light/dark e a cor principal da conta. O fundo decorativo é SVG local, sem recursos remotos. O cálculo do score e os contratos HTTP permanecem no backend.

As abas seguem o mesmo padrão de **Configurações**: barra compacta com fundo neutro, ícones e destaque padrão da aba ativa, usando os componentes compartilhados `TabsList` e `TabsTrigger`. Permanecem em uma linha, com rolagem horizontal em telas estreitas e navegação por teclado.

`partials/ClienteFinanceiroResumo.vue` consome o grupo `financeiro` e o `score` de `/clientes/:id/estatisticas`. A regra de pontuação está no backend em `app/services/clientes/README.md`. Tipos do contrato estão em `src/types/clienteFinanceiro.ts`. Não se calcula score no navegador nem se consulta o histórico financeiro por linha.

**Novo lançamento**, **Nova venda** e **Nova ordem de serviço** selecionam a aba e abrem o formulário padrão com o cliente atual preenchido. Dependem da permissão de criação e da visibilidade do módulo. As páginas operacionais expõem `openSave`; o detalhe aguarda o componente assíncrono montar antes de abrir. No contexto do cliente, a criação limpa os dados do formulário anterior, e os filtros da listagem permanecem isolados pelo `provideListingContext`. Salvar pelos fluxos existentes atualiza os indicadores do detalhe. Os botões também ficam acessíveis no mobile.

## Cobrar e exportar valores por período

No detalhe, **Cobrar / exportar período**, no cabeçalho junto das abas, abre `ClienteCobrancaPeriodo.vue`. O filtro inicia no mês atual e aceita outro mês ou datas de início/fim. Lista somente saldos a receber em aberto por vencimento em Brasília, descontando pagamentos parciais anteriores. Usa TanStack/DataTable, seleção entre páginas (até 500 parcelas) e total fixo no rodapé.

**Gerar link de pagamento** cria somente uma preferência de checkout do Mercado Pago. O cliente escolhe PIX, boleto, cartão ou outro método disponível na conta do recebedor. Não há cobrança financeira antecipada: o webhook cria a cobrança apenas quando o gateway informa um `payment` dessa preferência, após a escolha do cliente. Somente a confirmação de pagamento dá baixa; o método efetivamente escolhido é preservado.

**Exportar PDF** não exige integração de pagamento. Sem opções de pagamento, gera apenas o demonstrativo. Depois de gerar checkout, o PDF pode incluir seu link/QR Code. A opção **Incluir PIX manual no PDF** usa a chave salva em configurações e a exibe para conferência; neste modo o PDF mostra o PIX manual em vez do checkout. O backend relê a chave da conta e recusa uma configuração alterada desde a conferência. PIX manual não cria cobrança de gateway nem baixa automática: a equipe confere o comprovante e registra o pagamento no financeiro.

O checkout exige permissão financeira de criação, `canCreateCharge`, app ativo e credencial Mercado Pago. Repetir a tentativa mantém a chave de idempotência; a mesma seleção recupera a preferência existente, e sobreposições diferentes são recusadas enquanto o link está vigente. O backend recalcula os valores e valida vínculo com conta/cliente. O envio ao cliente continua manual. O contrato está em `backend/app/services/clientes/cobrancaPeriodo.openapi.yaml`.

Testes: `node node_modules/vitest/vitest.mjs run src/pages/clientes/partials/ClienteCobrancaPeriodo.spec.ts --maxWorkers=1`. A prévia `http://127.0.0.1:4196/?cobrancaQa=1#/clientes/28` usa chave PIX fictícia, dados paginados e checkout simulado, com aviso visível e sem pagamento real. Não valida persistência; os PDFs são conferidos com o gerador real do backend.

## Validação geral

`npm run qa:clientes` abre a prévia em `http://127.0.0.1:4196` com dados fictícios, gráficos e formulários reais, incluindo o modal global de confirmação ao descartar alterações. O adapter HTTP bloqueia gravações e o socket é inerte; a prévia não usa banco, sessão real ou backend. `#/clientes` exibe a listagem; `#/clientes/28`, o detalhe. Esta prévia não valida persistência no banco.

`#/clientes/34` oferece um perfil sintético com score crítico, ausência de contato e movimentações comerciais zeradas para conferir o mesmo modelo nesses estados.

Testes: `node node_modules/vitest/vitest.mjs run src/pages/clientes/DetalhesCliente.spec.ts src/pages/clientes/partials/ClienteFinanceiroResumo.spec.ts src/pages/clientes/partials/ClientePerfilSidebar.spec.ts src/pages/clientes/tabela/Mobile.spec.ts src/pages/financeiro/lancamentos/Home.spec.ts src/composables/useListingContext.spec.ts --maxWorkers=1`.

Regressão da ordenação por score: `node node_modules/vitest/vitest.mjs run src/pages/clientes/tabela/columnDef.spec.ts src/composables/useServerTable.spec.ts --maxWorkers=1`. A prévia sintética também responde às duas direções do score para conferir o menu e a sequência das linhas.

## Abas e origem da navegação

O parâmetro `tab` do detalhe do cliente define a aba (`resumo`, `cobrancas`, `lancamentos`, `vendas`, `ordens`). Links de cliente em vendas usam `?tab=vendas`; em lançamentos e parcelas, `?tab=lancamentos`; em OS, `?tab=ordens`. `EntityLink.clientTab` e `Select2Ajax.linkedClientTab` carregam esse contexto. A troca manual de aba atualiza a query sem remover outros parâmetros; URL sem aba ou com valor inválido abre o resumo.

Uma nova cobrança aberta pela aba Cobranças recebe o cliente no próprio `openSave`, inclusive no mobile. O cliente fica visível e bloqueado nesse contexto, é mantido em **Gerar outra** e não vaza para uma cobrança avulsa aberta fora do perfil. A persistência usa o vínculo direto da API; ver `api/docs/cobranca-vinculo-cliente.md` e a migration correspondente.

Prévia sem gateway/banco: `npm run qa:clientes`, URL `http://127.0.0.1:4196/?cobrancaQa=1#/clientes/28?tab=cobrancas`. A geração é simulada em memória e a listagem filtra pelo cliente enviado. O detalhe financeiro de QA (`#/financeiro/detalhes?id=70`) tem link para a aba de lançamentos do cliente.
