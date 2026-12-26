# Arquitetura do Frontend

## Objetivo
Este frontend concentra a interface principal do sistema em Vue 3. A base atual mistura ERP e modo `arena`, controlados por variáveis de ambiente e por rotas que escolhem páginas diferentes conforme o contexto.

## Stack principal
- Vue 3 com Composition API e Single File Components.
- Vite como bundler e ambiente de desenvolvimento.
- TypeScript em toda a aplicação.
- Pinia para estado global e por domínio.
- Vue Router para navegação, guards e metadados de permissão/layout.
- Tailwind CSS como base visual, com utilitários próprios e componentes `ui`.
- `reka-ui`, `vaul-vue`, `class-variance-authority`, `clsx` e `tailwind-merge` para primitives e composição de UI.
- `axios` para HTTP.
- `socket.io-client` para realtime.
- `vue-toastification` para feedback global.
- `@tanstack/vue-table`, `vue-chartjs`, `chart.js`, `maska`, `qz-tray` e `@vuepic/vue-datepicker` em fluxos específicos.
- `shadcn-vue` para Interface

## Entradas e infraestrutura
- `src/main.ts` monta a aplicação, registra Pinia, Router, Toast e o `DatePicker` global.
- `src/App.vue` envolve todos os layouts e portais no `components/layout/AppConfigProvider.vue`. Esse provedor coordena a compensação de rolagem do Reka com o `scrollbar-gutter: stable` de `assets/main.css` no desktop (a partir de 768 px), evitando deslocamentos entre páginas e ao abrir modais. O bloqueio do fundo continua ativo; mobile e navegadores sem suporte mantêm a compensação padrão.
- `src/router/index.ts` centraliza as rotas e usa `meta` para:
  - `layout`;
  - `isPublic`;
  - `permissao`.
  - `restauranteCapability`, nas telas privadas do app Restaurante.
- `src/utils/axios.ts` define o cliente HTTP, injeta o token e compartilha uma promessa de renovação entre consultas concorrentes. Todas recebem sucesso ou rejeição, cada consulta só pode ser repetida uma vez, e a promessa é liberada após sucesso ou falha para permitir uma nova sessão. Cancelamentos e sessões de suporte preservam seus fluxos próprios.
- `src/repositories/loja-repository.ts` usa o cliente autenticado do ERP nas rotas internas e um cliente público com `withCredentials` nas rotas por slug; tokens de cliente da loja nunca entram no store de autenticação do ERP.
- `src/composables/useRouterControl.ts` encerra o guard imediatamente para rotas `meta.isPublic` e redireciona rotas privadas sem token antes de consultar `getDataUsuario`; a inicialização de vitrines públicas não pode chamar `/usuarios/whoami` nem depender da sessão do ERP.
- `src/utils/worker.ts` e `src/utils/theme.ts` inicializam comportamento global adicional.
- `src/layouts/Main.vue` inicia `stores/restaurante/useRestaurantPrintAgent.ts` durante toda a sessão privada. Esse agente mantém o polling/evento da fila térmica independente da rota atual, restaura e processa várias conexões locais em paralelo — cada uma com token, impressora e papel próprios — e compartilha uma única sessão com o QZ Tray. `components/layout/RestaurantPrintStatusButton.vue` mostra o estado agregado no header; sair de `/restaurante/impressao` não interrompe a impressão, mas fechar o navegador ou o QZ Tray interrompe todas as conexões locais.

## Organização real do código
- `src/pages` organiza telas por domínio de negócio.
- `src/pages/dashboard/useDashboardRequests.ts` mantém as dependências entre fontes e widgets da dashboard geral. Usa `Promise.allSettled` para publicar as respostas válidas do lote mais recente via `useViewRequest`; falhas preservam a última resposta com aviso ou exibem indisponibilidade se não houver dados anteriores. A nova tentativa por widget consulta apenas suas fontes com falha. Consultas desabilitadas por módulo/permissão ficam fora do lote.
- `src/components` guarda componentes compartilhados e blocos reutilizáveis.
- `src/stores` concentra estado, formulários e ações de UI por domínio.
- `src/repositories` encapsula chamadas para a API.
- `src/composables` concentra lógica reutilizável e integrações entre UI e estado.
- `src/layouts` define a casca visual de cada grupo de páginas.
- `src/utils`, `src/lib`, `src/types` e `src/hooks` sustentam infraestrutura do app.

## Fluxo padrão de implementação
O fluxo dominante do app é:

`page -> store/composable -> repository -> axios -> backend`

Na prática:
- páginas montam layout, tabela, modais e ações visuais;
- stores seguram `form`, flags de modal, filtros e mutações locais;
- repositories fazem chamadas HTTP com métodos estáticos;
- composables resolvem comportamento transversal, como tabela server-side, guardas e confirmações.
- telas de detalhe operacional, como modais ricos de ordens de serviço e páginas de detalhe de produto, devem usar store + repository para carregar, recarregar e sincronizar resumo, itens, variantes e mensagens após cada ação.
- detalhes de produto com base + variantes devem separar claramente a visão da variante selecionada, a lista de variantes e a visão geral consolidada do produto base.
- telas de catálogo que misturam produto base e variante devem manter estado explícito para o modo de listagem e para o tipo de cadastro iniciado pelo usuário.
- dashboards operacionais, como o painel de produtos, devem consumir endpoints agregados do backend filtrados por período e sempre respeitar o `contaId` do contexto autenticado para evitar mistura entre contas.
- Use `components/dashboard/AjudaIndicador.vue` para explicações de métricas, com os componentes de popover do projeto. O gatilho deve ficar independente do link do card, das ações e do arraste. No Dashboard Geral, os textos seguem os IDs estáveis dos widgets e a ajuda dá lugar aos controles durante a personalização. Nos painéis Financeiro, de Vendas, Produtos e Serviços, as explicações refletem os filtros e as regras da API. Use `components/dashboard/CabecalhoCartaoPainel.vue` para reunir título, ícone Lucide e ajuda nos gráficos e rankings de Vendas, Produtos e Serviços.
- a dashboard principal deve compor uma visão executiva transversal reutilizando agregações já existentes de vendas, financeiro, produtos e serviços antes de exigir um endpoint agregador novo, mas os gráficos precisam respeitar o período selecionado na tela e os critérios operacionais corretos de cada domínio.
- centrais de relatório do domínio devem abrir com contexto pré-preenchido quando o usuário parte de uma linha, detalhe ou variante específica, reduzindo retrabalho na seleção de filtros.

## Convenções importantes
- O módulo costuma viver perto da sua tela: `Home.vue`, subpastas `tabela`, `modais`, `formulario`, `dashboard` e variantes mobile.
- Quando uma listagem desktop precisa de adaptação mobile, a preferência é manter a tabela no desktop e usar cards compactos + bottombar fixa no mobile, reaproveitando o store e o repository do domínio.
- Em `/loja-virtual`, Pedidos usa `DataTable` no desktop, cards no mobile e modal operacional no mesmo contexto; Personalização mantém preview e opções validadas, sem aceitar CSS/HTML arbitrário. O `themeConfig` persiste, entre outros tokens, `bgColor`, `headerColor` e `footerColor` para controlar separadamente as áreas da vitrine.
- A vitrine `/lojas/:slug` aplica os mesmos contratos de tema da configuração, não passa pela transição global de rota do ERP e usa `useStorefrontLightTheme` para manter somente as rotas da loja em modo claro, restaurando o tema escolhido do ERP ao desmontar. O carrinho fica em `localStorage` com chave por slug, mas preço, frete e disponibilidade sempre são recalculados pelo backend antes do pedido.
- As rotas públicas de cliente (`login`, `cadastro`, verificação, recuperação, conta e histórico) guardam somente o access token curto por loja; o refresh token permanece em cookie `HttpOnly`. A mudança entre os modos do componente de conta deve recarregar o estado da rota reutilizada. Na vitrine, uma sessão válida identifica o cliente no header e preenche o checkout com nome, e-mail, telefone e endereço principal (ou primeiro endereço) retornados por `auth/me`.
- No domínio `assinaturas`, essa consistência é obrigatória para planos, assinaturas, cobranças e comodatos: desktop com `DataTable`, mobile com cards paginados e ações concentradas na bottombar.
- Em formulários do domínio `assinaturas`, relações dinâmicas devem usar o select com busca padrão (`Select2Ajax`) e datas editáveis devem usar o `Calendarpicker` baseado em `@vuepic/vue-datepicker`.
- O detalhe de assinatura deve reutilizar o mesmo padrão de tabs do detalhe de produto para separar `Cobranças`, `Comodatos` e `Histórico`, sem introduzir uma nova variação visual para esse tipo de navegação contextual.
- A geração manual de ciclo em assinaturas deve passar por confirmação explícita em modal, com loading no botão de confirmação e bloqueio de duplo clique enquanto a ação estiver em andamento.
- Ações destrutivas em assinaturas e planos devem reutilizar o fluxo de confirmação já existente e refletir imediatamente a atualização da listagem após exclusão, respeitando bloqueios de negócio retornados pelo backend.
- Cobranças recorrentes precisam tratar referência do gateway e link retornado como parte do estado visível do ciclo, permitindo gerar, cancelar, estornar e reajustar a cobrança a partir do mesmo contexto operacional.
- A página `/whatsapp` (app `whatsapp`) concentra a gestão de instâncias W-API: conexão por QR Code/pairing code, ações da instância e configuração de webhooks. Tokens nunca devem ser exibidos; a UI deve mostrar apenas que o token está configurado. Webhooks devem ser configurados por modal de confirmação, com URLs preenchidas a partir do backend e feedback por callback enviado à W-API.
- A página `/atendimento` (app `atendimento`, `pages/atendimento/AtendimentoPage.vue`) é a central operacional do canal: listagem de conversas, leitura/envio de mensagens, vínculo com cliente e status de atendimento em tempo real. Reaproveita o mesmo backend `/api/whatsapp` de conversas/mensagens (isolado por `contaId`) e consome os eventos Socket.IO `whatsapp:conversa:updated` e `whatsapp:mensagem:created`. Uma conversa pode ser iniciada a partir de um cliente via `POST /api/whatsapp/conversas/iniciar` (diálogo "Nova" ou parâmetro de rota `?cliente=<id>`); a ficha do cliente só deve oferecer esse atalho quando o app `atendimento` estiver ativo e o cliente tiver telefone/WhatsApp. Cada instância é uma caixa de atendimento: o seletor de caixas filtra a lista por `instanciaId` (`GET /api/whatsapp/conversas?instanciaId=`), mantendo o mesmo isolamento por `contaId`. O ciclo de vida da conversa é ESPERA (PENDENTE) → ABERTA → FINALIZADA: uma nova mensagem do cliente entra em ESPERA e só passa a ABERTA quando alguém assume via "Atender" (`POST /api/whatsapp/conversas/:id/atender`, que grava `atendenteId`) ou responde; a UI bloqueia o envio enquanto a conversa não estiver ABERTA para manter os KPIs de atendimento confiáveis. O menu `atendimento` é um pai com submenus (Painel, Chat, Agentes, Relatórios); apenas o Chat está implementado, os demais são placeholders. O chat oferece ações rápidas no composer (abertas pelo ícone Blocks ou por `/`) para enviar dados do sistema ao cliente; a primeira ferramenta é **Venda**, que exige contato vinculado a um cliente e restringe as vendas às do cliente vinculado (backend valida ambos em `whatsAppService.listConversationSales`/`sendConversationSale`).
- A tela `configs/ConfiguracaoPage.vue` continua concentrando preferências operacionais da conta, incluindo eventos de notificação, flags globais do financeiro e os parâmetros remanescentes que não pertencem à App Store.
- A aparência também controla `ParametrosConta.estiloUi`, uma preferência compartilhada por conta. `PADRAO` mantém a navegação por sidebar; `CARDS` usa `pages/navegacao/NavigationHome.vue` e `CardsNavigationHub.vue` para derivar módulos e submenus do mesmo `sidebarMenuOptions` já filtrado por permissões, apps e capacidades. As rotas operacionais continuam no layout principal, porém o layout oculta a sidebar nesse modo.
- A decisão do gateway da mensalidade SaaS agora vive em `admin/configuracoes/Home.vue`, exclusiva de superadmin, e sincroniza `Contas.gateway` para refletir o comportamento real das próximas cobranças da plataforma.
- Quando a renovação do SaaS usar AbacatePay, a UI continua tratando o pagamento como checkout hospedado, mas o link passa a oferecer PIX e cartão no mesmo fluxo, sem criar uma UX paralela fora da jornada já existente da assinatura da conta.
- No financeiro operacional e na automação recorrente interna, o AbacatePay usa as credenciais salvas em `ParametrosConta`, mantendo separado o contexto global do SaaS e o contexto do cliente.
- Em financeiro, contas e categorias continuam como fluxos auxiliares de configuração, enquanto a navegação operacional principal pode expor `lancamentos`, `acompanhamento`, `contas a receber` e `contas a pagar` como entradas separadas quando isso reduzir fricção para o usuário final.
- O módulo financeiro deve tratar dashboards, acompanhamentos, calendários operacionais e telas de detalhe com base em parcelas reais, separando saldo realizado, saldo previsto, pendências e atrasos, sempre respeitando o `contaId` autenticado em toda consulta e filtro.
- O lançamento financeiro deve aceitar parcelamento mensal, semanal, diário, quinzenal ou personalizado em dias, permitir valor total dividido ou valor fixo por parcela, manter campos operacionais recorrentes preenchidos entre lançamentos em lote manual, expor importação em massa por CSV no próprio domínio e oferecer edição rápida restrita a descrição, categoria, conta, cliente/fornecedor e forma de pagamento padrão, preservando valores, datas e parcelamento já lançados.
- A tela de contas financeiras deve combinar CRUD do cadastro com uma página detalhada acessível em `/financeiro/contas/:id`, com resumo da conta, entradas, saídas, pendências, lista filtrável de movimentações vinculadas, saldo atual calculado em tempo de consulta, transferência entre contas com opção de gerar financeiro ou apenas mover os lançamentos filtrados com prévia de parcelas/lançamentos afetados e ajuste manual de saldo com modo financeiro ou ajuste interno invisível nas listagens.
- Os cards de resumo por conta no painel financeiro devem reaproveitar o mesmo repertório de ações da listagem de contas, sem criar uma segunda convenção de UI para editar, detalhar, transferir ou ajustar saldo.
- O mesmo domínio costuma combinar página, store e repository próprios.
- O frontend usa contrato tipado local em `src/types/schemas.ts`, espelhando os domínios principais do backend.
- O guard de rotas consulta dados do usuário, status da conta e permissão antes de liberar navegação.
- Para o Restaurante, `uiStore` também carrega `/v1/restaurante/acesso`; sidebar, guard e ações usam as mesmas capacidades específicas validadas pelo backend.
- Na impressão do Restaurante, **ponto de produção** (Cozinha, Bar, Pizzaria) é o único dono ativo das categorias que produz, enquanto **conector QZ** é a credencial lógica de uma impressora. Balcão e expedição que não produzem entram como saídas simultâneas da regra do ponto, sem criar tickets KDS. Um computador pode hospedar vários conectores no mesmo navegador/QZ Tray, um por impressora; cada regra gera um trabalho persistente por saída. A contingência é outro conector elegível que substitui somente sua saída em caso de falha, não uma cópia adicional. O backend considera um conector “online” quando recebeu heartbeat nos últimos 30 segundos; no frontend esse estado é apresentado como “conectado agora” e permanece distinto do cadastro `ativa` e da flag local `enabled`.
- O layout muda por `meta.layout` e o conteúdo também pode mudar por `VITE_MODE_SYSTEM`.

## Áreas especiais
- `public/` contém manifesto, service worker e assets públicos.
- `dist/` é artefato gerado de build.
- `src/components/ui/` concentra primitives reutilizáveis e deve ser a primeira opção antes de criar UI nova.
- `src/components/mobile/` concentra padrões móveis compartilhados, como bottombar fixa para listagens e atalhos operacionais.
- `src/pluguins/socket.ts` e `src/utils/qzTray.ts` mostram integrações de runtime que impactam a experiência.

## Regras para futuras mudanças
- Preservar a separação por domínio já adotada em `pages`, `stores` e `repositories`.
- Reutilizar componentes de `components/ui`, `components/layout` e `components/formulario` antes de criar novos.
- Não introduzir novo padrão de acesso HTTP fora de `repositories` sem motivo forte.
- Manter `meta.layout`, `meta.permissao` e `meta.isPublic` coerentes com as regras existentes do router.
- Tratar `arena` como variação real do produto, não como exceção pontual.
- `src/pluguins/socket.ts` envia o access token no handshake, deixa o backend determinar a conta autorizada e encerra a conexão no logout. Esse contrato sustenta a presença da listagem CEO sem contar acesso de suporte como usuário do assinante.
s regras existentes do router.
- Tratar `arena` como variação real do produto, não como exceção pontual.
