# Componentes Compartilhados

## Padrão de UX das listagens

- `DataTable.vue` oferece `searchPlaceholder` e `columnLabels` opcionais. O menu de colunas usa o rótulo informado, `meta.label`, cabeçalho textual ou o identificador separado em palavras, nessa ordem.
- A busca tem nome acessível, foco visível no grupo e ação **Limpar busca**. Uma busca sem resultado orienta a mudar ou limpar o termo; erro de conexão não apresenta o estado vazio de cadastro.
- A persistência existente de filtros, página e colunas permanece em `useServerTable`/`serverTableState`.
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

## Padrão de uso
- `mobile/MobileBottomBar.vue` distribui igualmente os botões/links filhos diretos e mantém a área de toque mínima de 44 px. Não envolver as ações em um contêiner extra. Componentes de menu devem usar o trigger `as-child` para manter o botão como filho direto da barra. Limitar a barra a até cinco ações e agrupar ações secundárias em **Mais** para caber em celulares de 320 px.
- Primeiro tentar compor a tela com `components/ui`.
- Depois reaproveitar componentes de `layout`, `formulario`, `tabela` e `graficos`.
- Só criar componente novo quando o bloco realmente for reutilizável em mais de uma tela ou reduzir complexidade da página.

## Regras
- Componentes desta pasta devem ser genéricos ou claramente compartilháveis.
- Se o componente existe apenas para um módulo específico, prefira mantê-lo perto da página em `pages/<dominio>`.
- Manter a linguagem visual, densidade, espaçamento e naming já presentes no projeto.
- Ao alterar `ui/`, considerar impacto em vários módulos antes de editar.
