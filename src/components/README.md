# Componentes Compartilhados

## Padrão de UX das listagens

- `ui/tooltip/AppTooltip.vue` padroniza informações complementares usando os primitives de tooltip Reka/shadcn já existentes. Exemplo: `<AppTooltip text="Informação curta"><Button aria-label="Atualizar" size="icon">…</Button></AppTooltip>`. O slot deve conter um único elemento ou componente que encaminhe atributos/eventos ao elemento raiz (`as-child`); o wrapper não cria botões nem altera o clique original. O controle continua responsável pelo nome acessível, pelo foco e pela ação. Indicadores sem ação podem usar `span` com `tabindex="0"`, `role="img"`, `aria-label` e foco visível; evite botões dentro de links.
- A dica abre por mouse/foco, fecha com Escape e não recebe conteúdo interativo. Usa delay de 150 ms, portal com a camada do modal, quebra de linhas e largura limitada ao viewport. `text` vazio mantém somente o slot; `side`, `align`, `delayDuration` e `contentClass` são opcionais. Não combinar com `title` nativo no gatilho ou em ancestrais. Informações essenciais permanecem visíveis ou em nomes acessíveis; ajuda extensa/interativa continua em popovers, como `dashboard/AjudaIndicador.vue`, que também oferece clique/toque.
- Aplicações atuais do wrapper: cartão e lembrete de vencimento na listagem financeira; vínculo/desvínculo de fatura; atualização da conta financeira; controles de personalização da Dashboard; detalhes de uso de IA e ajudas compactas do Restaurante. Não exige provider global, biblioteca nova ou alteração de API. Regressões de teclado, Escape, clique preservado, conteúdo vazio e portal em modal: `npx vitest run src/components/ui/tooltip/AppTooltip.spec.ts --maxWorkers=1`.

- `graficos/BarChart.vue` aceita `plugins` locais opcionais e registra `LineController` para gráficos combinados de barras e linha. As demais instâncias mantêm os comportamentos atuais. A Dashboard usa um plugin local para rotular os pontos de saldo com moeda, mantendo legenda/tooltip, baixa cor e movimento reduzido. A tabela acessível complementar fica num wrapper `sr-only`, sem aplicar a ocultação diretamente ao elemento `table`, para impedir overflow de suas células em telas estreitas.

- `DataTable.vue` aceita `rowAction: { label(row), onClick(row) }` opcional. Linhas reais passam a ter foco, nome acessível, cursor e abertura por clique/Enter/Espaço. Links, botões, campos, labels, controles com role interativo, cliques com modificadores e seleção de texto preservam seu comportamento. Skeletons, estados vazios e tabelas sem essa opção continuam sem ação adicional. Empréstimos usa essa opção mantendo o nome do cliente como link independente para o perfil.

- `DataTable.vue` oferece `searchPlaceholder` e `columnLabels` opcionais. O menu de colunas usa o rótulo informado, `meta.label`, cabeçalho textual ou o identificador separado em palavras, nessa ordem.
- A busca tem nome acessível e foco visível. O contorno de foco fica dentro do campo (`ring-inset` e borda de foco), com o input transparente sobre o fundo do grupo, para não ser cortado por contêineres com rolagem horizontal. Busca e **Limpar filtros** formam um grupo horizontal sem quebra interna: o campo reduz de largura, enquanto filtros adicionais e controles de tamanho/colunas podem ocupar outra linha. Uma busca sem resultado orienta a mudar ou limpar o termo; erro de conexão não apresenta o estado vazio de cadastro.
- `ui/input/Input.vue` também usa foco interno e borda de foco nas duas variantes, simples e com `iconLabel`, cobrindo buscas de listas, modais, selects e Modo Fácil sem depender do padding externo. O mesmo padrão foi aplicado às buscas nativas de quadras/reservas/vendas/comandas da Arena, cobranças mobile, SelectMultiple e PDV. A busca agrupada de comandas da Arena usa o foco no contêiner e input transparente, como a DataTable. Tamanho, filtros, eventos e máscaras dos campos são preservados.
- A persistência existente de filtros, página e colunas permanece em `useServerTable`/`serverTableState`.
- No feedback `subtle`, o skeleton reutiliza a quantidade de linhas da última página visível (respeitando `pageSize`) e suas alturas medidas após o render. Usa o mesmo padding das células reais; sem medidas anteriores, a altura base é `2.75rem`. `ResizeObserver` renova as medidas quando o layout muda. Assim, páginas de 20/50 linhas e células com conteúdo mais alto não alternam artificialmente para dez linhas de 48 px durante a consulta. Páginas finais com menos registros ainda podem mudar de altura ao mostrar a resposta real.
- O termo pesquisado aparece somente no campo de busca; a `DataTable` não repete “Busca: …” entre os filtros e a tabela. O slot de ações em massa continua disponível nessa posição.
- Quando `DataTable` recebe o mesmo objeto de filtros do `provideFilterFeedback`, ela assume a limpeza na barra da busca e usa a ação de reset da página. Os controles externos desse contexto ficam ocultos para evitar duplicação; voltam ao desmontar a última tabela correspondente. `ActiveFilterStatus inline` é usado no grupo da busca e na `MobileBottomBar`, preservando a limpeza móvel mesmo quando uma tabela desktop continua montada e oculta por CSS.
- `useConfirm` resolve como cancelamento também quando o diálogo fecha por Escape, overlay ou gesto do drawer. Uma nova confirmação cancela a anterior, evitando promessas pendentes.

## Papel da pasta
`components` agrupa peças reutilizáveis do frontend. Ela não substitui `pages`: serve para blocos genéricos, estruturas compartilhadas e elementos visuais reaproveitados entre módulos.

## Subgrupos atuais
- `ui/`: primitives reutilizáveis baseadas no design system atual.
- `layout/`: header, sidebar, prompts e componentes da casca do app; `RestaurantPrintStatusButton.vue` expõe no header o estado persistente do agente QZ do Restaurante e o atalho para sua configuração.
- `formulario/`: modais, selects, upload e entradas reutilizáveis; `calendarpicker.vue` aceita limites opcionais `minDate` e `maxDate` para impedir datas inválidas no próprio seletor.
- `formulario/Select2AjaxCreate.vue`: variante independente do select assíncrono que mantém busca/seleção por API e oferece criação rápida por nome quando não existe resultado exato, sem alterar o contrato do `Select2Ajax` existente.
- `tabela/`: blocos genéricos de tabela e células; `DataTable.vue` aceita `emptyTitle` e `emptyDescription` opcionais para ajustar o estado vazio ao domínio sem perder busca e paginação compartilhadas. Falhas de carregamento exibem mensagem e botão de nova tentativa sem apagar as linhas anteriores.
- `graficos/`: wrappers de gráficos.
- `calendario/`: calendário compartilhado e variantes de mês, semana, dia e agenda. O contrato genérico `CalendarEvent` permite reutilização entre OS e reservas, com eventos clicáveis e criação rápida por horário.
- `hooks/`: componentes de apoio como confirmações e integrações visuais.

O `formulario/calendarpicker.vue` recebe o tema global em `assets/style.css`: as variáveis `--dp-*` usam os tokens de input/popover, texto, borda, foco, seleção e estados desabilitados do sistema. O campo acompanha o `Input` (superfície `card`, borda `input`, foco interno, fonte/tamanho e raio `--radius * 0.75`); o popup usa `popover`/`border` e respeita cores personalizadas, tema claro/escuro, baixa cor e cantos retos/arredondados. O mapeamento cobre os dois temas da biblioteca e continua funcionando quando o menu é teleportado para o diálogo ou body. A fonte usa `--app-font` também no campo, dias, cabeçalhos, botões, atalhos, mês/ano e seleção de horário, inclusive nos menus teleportados. As cinco opções do tema (Inter, Roboto, Poppins, Montserrat e Sora) foram conferidas no navegador em data, mês, data/hora e intervalo, verificando carregamento real e fonte aplicada aos textos. Não adicionar cores hexadecimais nem fontes fixas aos seletores `.dp__theme_*`. Datas, mês, data/hora, intervalos, limites e eventos preservam seus contratos; a área de toque mínima de 44 px no mobile é mantida. Validação funcional: `npx vitest run src/components/formulario/calendarpicker.spec.ts src/utils/themeCustomization.spec.ts`; a conferência visual deve incluir input, popup, foco, seleção e modal em desktop/mobile.

## Padrão de uso

`hooks/ConfirmModal.vue` mantém as confirmações de `useConfirm` no `ModalView`, com largura `lg`, cabeçalho compacto e ações no slot `footer`. Usa `Button` do kit e duas colunas a partir de `sm`, com quebra de textos longos dentro dos botões; no mobile as ações ocupam toda a largura. A área de corpo vazia fica oculta, evitando espaço extra. Cancelar/fechar continua preservando alterações; confirmar resolve somente a ação afirmativa. Camadas de modais aninhados e comportamento de dialog/drawer permanecem no componente compartilhado.

`tabela/DataTable.vue` oferece o slot `filters` na mesma barra da busca, antes dos controles de tamanho/colunas, e `footer-summary` com `{ rows, total, loading, error }`. `rows` são somente os registros da página atual; cada domínio decide como resumi-los. A prop `recordLabel` personaliza “Exibindo N de T registros”. A paginação numerada fica **à direita por padrão** (`paginationAlign="right"`). `paginationAlign="center"` é uma opção explícita para posicioná-la entre contagem e resumo, usada na listagem financeira. Há setas, página ativa e janela compacta no mobile. Os slots são opcionais e preservam o toolbar de ações em massa. Busca, ordenação, estados de carregamento/erro e persistência continuam no fluxo compartilhado.
- `mobile/MobileBottomBar.vue` distribui igualmente os botões/links filhos diretos e mantém a área de toque mínima de 44 px. Não envolver as ações em um contêiner extra. Componentes de menu devem usar o trigger `as-child` para manter o botão como filho direto da barra. Limitar a barra a até cinco ações e agrupar ações secundárias em **Mais** para caber em celulares de 320 px.
- Primeiro tentar compor a tela com `components/ui`.
- Depois reaproveitar componentes de `layout`, `formulario`, `tabela` e `graficos`.
- Só criar componente novo quando o bloco realmente for reutilizável em mais de uma tela ou reduzir complexidade da página.

## Regras
- Componentes desta pasta devem ser genéricos ou claramente compartilháveis.
- Se o componente existe apenas para um módulo específico, prefira mantê-lo perto da página em `pages/<dominio>`.
- Manter a linguagem visual, densidade, espaçamento e naming já presentes no projeto.
- Ao alterar `ui/`, considerar impacto em vários módulos antes de editar.

## Validação dos selects em formulários

`ui/select/Select.vue` valida `required` a partir do valor do componente, sem depender das opções montadas no select nativo do Reka (que mudam com busca, paginação e carregamento AJAX). `SelectFormValidation.vue` participa da validação HTML do formulário e direciona o foco ao primeiro campo inválido visível; `SelectTrigger.vue` aplica o destaque e os atributos acessíveis do erro. O select nativo continua disponível para FormData/autofill, sem duplicação de valores. Campos opcionais, desabilitados e a obrigatoriedade condicional são respeitados.

A regra atende também `Select2Ajax` e `Select2AjaxCreate`, incluindo os formulários de vendas, OS, financeiro e reservas. Não usar `novalidate` para contornar problemas de sincronização. A regressão está em `formulario/SelectNativeValidation.spec.ts`.

Para conferir os modais reais sem gravar dados, executar `npm exec vite -- --config vite.form-validation-qa.config.ts` e acessar `http://127.0.0.1:4197/`. A prévia usa respostas fictícias e simula os envios de venda/OS localmente. Testar o envio com vendedor inicial, o bloqueio sem vendedor e o envio após corrigir a seleção; em OS, selecionar cliente e adicionar um item antes de registrar.
