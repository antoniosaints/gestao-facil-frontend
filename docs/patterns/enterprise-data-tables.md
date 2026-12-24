# GESTÃO FÁCIL — ENTERPRISE DATA TABLE DESIGN SYSTEM

Act as a Senior Product Designer, UI/UX Specialist and Senior Frontend Engineer experienced in building premium enterprise SaaS platforms, ERP systems and high-density administrative interfaces.

Your task is to redesign the existing Products listing page of Gestão Fácil, using the attached screenshot as the PRIMARY VISUAL REFERENCE, and establish a reusable design system for all future data listing pages throughout the application.

The final result must look like a mature, professionally designed commercial software platform.

All interface content must remain in Brazilian Portuguese (pt-BR).

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
01. ANALYZE THE EXISTING PROJECT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Before implementing any changes:

- Inspect the existing project architecture.
- Identify the frontend framework and component library.
- Understand the current design system.
- Analyze existing light and dark themes.
- Inspect the Products page and its dependencies.
- Understand API integrations and business logic.
- Identify reusable components.
- Review existing permissions and access controls.
- Understand how products, variants, categories, inventory and pricing work.

Preserve all existing functionality, business rules, API integrations, permissions and database relationships.

Do not introduce unnecessary dependencies.
Do not create duplicate implementations.
Do not replace working functionality with simulated data.

Implement the redesign directly in the existing project.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
02. VISUAL DIRECTION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Closely follow the attached visual reference.

Pay special attention to:

- Overall layout proportions.
- Information density.
- Compact KPI cards.
- Integrated miniature charts.
- Rounded containers.
- Subtle borders.
- Lightweight typography.
- Horizontal alignment.
- Clean table structure.
- Compact toolbar.
- Discreet action buttons.
- Elegant spacing.
- Professional visual hierarchy.

Create a sophisticated enterprise interface with a modern, lightweight and highly functional appearance.

The interface should feel natural, precise and carefully designed by a professional product design team.

Avoid:

- Generic AI-generated dashboard aesthetics.
- Excessive gradients.
- Excessive shadows.
- Oversized typography.
- Oversized cards.
- Unnecessary decorative elements.
- Excessive rounded badges.
- Excessive use of blue.
- Large empty spaces.
- Heavy borders.
- Excessive bold text.
- Repetitive colorful icons.
- Multiple nested card containers.
- Unnecessary animations.
- Excessive glassmorphism.

Every visual element must serve a clear purpose.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
03. COLOR SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Maintain the existing Gestão Fácil brand identity and support both light and dark themes.

Use the following colors as visual guidelines, adapting them to the existing design tokens.

LIGHT THEME

Page background: #F3F7FB
Primary surface: #FFFFFF
Secondary surface: #F8FAFC
Primary text: #17212B
Secondary text: #64748B
Muted text: #94A3B8
Borders: #E2E8F0
Row hover: #F1F6FC
Selected row: #EAF2FF
Primary blue: #2563EB

DARK THEME

Page background: #080E1B
Primary surface: #101827
Secondary surface: #151F30
Primary text: #F1F5F9
Secondary text: #A4B1C3
Muted text: #8190A5
Borders: #243044
Row hover: #19263A
Selected row: #172D50
Primary blue: #3B82F6

SEMANTIC COLORS

Success: #22C55E
Warning: #F59E0B
Danger: #EF4444
Information: #0EA5E9
Purple: #8B5CF6

Create semantic design tokens using the existing theme architecture.

Ensure appropriate accessibility contrast in both themes.

The light theme may include a very subtle blue atmospheric gradient near the top of the content area, following the reference image.

Keep the dark theme equally refined, using subtle differences between surfaces to establish depth.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
04. TYPOGRAPHY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Use the existing application font when appropriate.

Preferred fonts:
- Inter
- Geist
- Manrope

Typography hierarchy:

Page title:
- 20–22px
- Font weight 600

KPI labels:
- 12–13px
- Font weight 500

KPI values:
- 24–28px
- Font weight 650–700

KPI supporting text:
- 12px
- Font weight 400

Table headers:
- 12–13px
- Font weight 500

Table content:
- 13–14px
- Font weight 400–500

Buttons:
- 13px
- Font weight 500

Secondary information:
- 12px
- Font weight 400

Use tabular numbers for financial values, quantities and numerical statistics.

Avoid excessive font-weight variation.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
05. PAGE STRUCTURE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Organize the Products page into three main sections.

SECTION A — PAGE HEADER

Left side:

- Produtos
- Optional favorite icon, if supported by the application.

Right side:

- Produtos base / Variantes segmented control.
- Filtros.
- Visões.
- Ações.
- + Novo produto.

Use compact controls with elegant rounded corners.

The primary creation button should be the most visually prominent action.

Remove unnecessary subtitles when the page title already provides sufficient context.

Preserve the existing application navigation and sidebar.

SECTION B — KPI OVERVIEW

Create a horizontal row containing six compact statistical cards.

SECTION C — DATA TABLE

Create one unified container containing:

- Search controls.
- Active filters.
- Export functionality.
- Table configuration.
- Data table.
- Bulk actions.
- Pagination.

Avoid unnecessary containers inside this area.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
06. KPI CARDS WITH MINIATURE CHARTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Reproduce the visual proportions of the KPI cards in the attached reference.

Each card should have:

- Height between 84px and 100px.
- Border radius between 16px and 18px.
- Subtle 1px border.
- Very soft or imperceptible shadow.
- Compact internal padding.
- Label aligned to the top left.
- Large numerical value.
- Supporting information below the value.
- Small integrated chart on the right side.

The chart must feel naturally integrated into the card.

Avoid large decorative icon backgrounds.

Implement the following indicators when supported by real application data.

CARD 1 — Produtos cadastrados

- Total number of base products.
- Supporting text with active products.
- Blue miniature line chart.
- Historical product registration evolution.

CARD 2 — Valor em estoque

- Total inventory valuation.
- Use the existing inventory valuation rules.
- Green or teal miniature area chart.
- Supporting information explaining the valuation basis.

CARD 3 — Estoque baixo

- Number of products or SKUs below their configured minimum.
- Orange miniature bar chart.
- Supporting text identifying items requiring attention.

CARD 4 — Esgotados

- Number of products or SKUs without available stock.
- Red miniature bar chart.
- Supporting text showing the percentage of the monitored catalog.

CARD 5 — Variantes

- Total number of registered variants.
- Purple miniature line chart.
- Supporting information about products with variants.

CARD 6 — Sem movimentação

- Number of products without inventory movement during the selected period.
- Default period of 30 days.
- Neutral miniature bar chart.
- Clearly display the evaluation period.

IMPORTANT DATA RULES

- Use real data from the application.
- Never fabricate historical information.
- Never generate random chart values.
- Never calculate global statistics using only the current paginated page.
- Avoid double-counting base products and variants.
- Respect existing inventory units and stock-control settings.
- Clearly distinguish unavailable information from zero values.
- If historical data is unavailable, display a clean numerical card without a fake chart.
- Respect financial permissions when displaying inventory valuation.

When a KPI represents a filterable condition, clicking the card should apply the corresponding filter to the table.

Show a subtle active state and allow users to clear the selected filter.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
07. MAIN TABLE CONTAINER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create a unified data table container visually inspired by the attached screenshot.

Specifications:

- Full available width.
- Border radius of approximately 18–20px.
- Subtle outline.
- Minimal shadow.
- Internal horizontal padding of 14–18px.
- Appropriate spacing between toolbar and table.
- Consistent alignment.
- Clean surface.
- Integrated footer.

The container should feel like a complete professional data management workspace.

Avoid placing each table row inside its own individual card.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
08. TABLE TOOLBAR
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create a compact toolbar inside the main table container.

LEFT SIDE

Implement an integrated search control containing:

- Search field selector.
- Vertical separator.
- Search icon.
- Search input.
- Clear search action.

Available search fields:

- Todos os campos.
- Nome do produto.
- Código.
- SKU.
- Código de barras.
- Categoria.
- ID interno.

Only expose fields supported by the actual system.

Example placeholder:

"Buscar produtos..."

The search component should have a pill-shaped appearance inspired by the attached reference.

RIGHT SIDE

Include:

- Exportar.
- Configurações.
- Atualizar, using a discreet icon button.

Button specifications:

- Height between 32px and 36px.
- Thin borders.
- Rounded corners.
- Small outline icons.
- Comfortable horizontal padding.
- Smooth hover transitions.

Use a consistent icon library already available in the project.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
09. TABLE DESIGN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The table is the most important part of this redesign.

It must support high information density while remaining comfortable to read.

Follow the attached screenshot as closely as possible.

TABLE HEADER

- Transparent or extremely subtle background.
- Height between 36px and 40px.
- Lightweight typography.
- Subtle vertical separators between column headers.
- Small sorting indicators.
- Clear hover states.
- Sticky header during vertical scrolling.
- Proper alignment with table content.

TABLE ROWS

- Default height between 40px and 44px.
- Thin horizontal separators.
- No heavy vertical borders.
- Subtle hover background.
- Smooth 120–180ms transitions.
- Consistent vertical alignment.
- Compact horizontal spacing.
- Clear selected-row state.

Avoid excessive white space.

The interface should comfortably display many products simultaneously, following the density of the visual reference.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
10. PRODUCT TABLE COLUMNS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Organize the default columns as follows:

1. Selection checkbox.
2. Inventory status indicator.
3. Product.
4. Standard code.
5. Category.
6. Variants.
7. Available inventory.
8. Cost price.
9. Selling price.
10. Profit margin.
11. Actions.

Adapt the final selection according to available screen width, existing data and permissions.

PRODUCT COLUMN

- Small product thumbnail, approximately 28–32px.
- Border radius of 6–8px.
- Product name aligned horizontally.
- Medium font weight.
- Elegant neutral placeholder for missing images.
- Prevent broken image icons.
- Allow the product name to open the existing product details.

CODE COLUMN

- Display the existing SKU or standard product code.
- Use regular, readable typography.
- Provide a discreet copy action on hover.
- Avoid unnecessary decorative icons.

CATEGORY COLUMN

- Use lightweight text.
- Optional small colored dot for category identification.
- Avoid excessive colored badges.
- Display "Sem categoria" using muted text.

VARIANTS COLUMN

- Display the number of variants.
- Include a subtle expansion chevron when applicable.
- Allow inline expansion to inspect variants.

INVENTORY COLUMN

- Display quantity and measurement unit.
- Respect decimal quantities.
- Support units such as un, kg, g, L, m and other existing units.
- Align numerical values consistently.
- Never aggregate incompatible measurement units.

COST PRICE

- Respect existing permissions.
- Format in Brazilian Real.
- Align to the right.

SELLING PRICE

- Format in Brazilian Real.
- Align to the right.
- Use consistent typography.
- Avoid displaying every price in bright green.
- Follow existing pricing rules for products with multiple variants.
- Clearly indicate price ranges when appropriate.

PROFIT MARGIN

- Use the existing business calculation.
- If applicable, calculate gross margin as:
  ((selling price - cost price) / selling price) × 100.
- Handle missing costs and zero selling prices safely.
- Never confuse margin with markup.
- Respect access permissions.

ACTIONS COLUMN

Replace the current large blue menu buttons with discreet horizontal or vertical three-dot buttons.

- Neutral appearance.
- Compact size.
- Subtle hover background.
- Accessible focus state.
- Consistent alignment.
- Sticky right column when necessary.

Keep the internal database ID hidden by default while making it available through column settings.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
11. INVENTORY STATUS INDICATORS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Use small circular status indicators inspired by the attached reference.

Size: 8–10px.

Green:
- Estoque disponível.

Orange:
- Estoque baixo.

Red:
- Esgotado.

Gray:
- Estoque não controlado or inactive, according to existing business rules.

Implement descriptive tooltips and accessible labels.

Do not rely exclusively on color to communicate status.

Apply the existing inventory rules for products containing multiple variants.

Do not classify a product as fully out of stock when only one of its variants is unavailable.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
12. EXPANDABLE PRODUCT VARIANTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Allow products with multiple variants to expand directly inside the table.

The expanded area should include:

- Variant name.
- Attributes.
- SKU.
- Barcode.
- Available inventory.
- Cost price.
- Selling price.
- Inventory status.
- Individual actions.

Use a slightly different surface color to distinguish the expanded content.

Maintain alignment with the parent table.

Use subtle expansion animations.

Avoid opening unnecessary modals for simple variant inspection.

Preserve the existing separate Variantes view.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
13. CONTEXTUAL ACTION MENU
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create a professional contextual dropdown menu for each product.

Organize available actions into logical groups.

GENERAL

- Visualizar produto.
- Editar produto.
- Duplicar produto.
- Gerenciar variantes.

INVENTORY

- Entrada de estoque.
- Saída de estoque.
- Ajustar estoque.
- Histórico de movimentações.

ADDITIONAL

- Imprimir etiquetas.
- Copiar código.
- Alterar preços.

MANAGEMENT

- Ativar ou desativar.
- Excluir produto.

Use subtle separators between groups.

Destructive actions must appear in red and require appropriate confirmation.

Only expose actions supported by the system and permitted for the current user.

Do not bypass existing inventory workflows or audit requirements.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
14. ADVANCED FILTERS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Implement a clean filter popover or side panel containing available filters such as:

- Categoria.
- Fornecedor.
- Marca.
- Situação do produto.
- Situação do estoque.
- Faixa de preço.
- Faixa de custo.
- Unidade de medida.
- Produtos com variantes.
- Produtos sem imagem.
- Produtos sem categoria.
- Data de cadastro.
- Última movimentação.

Include:

- Aplicar filtros.
- Limpar filtros.
- Active filter counter.
- Removable filter chips.
- Clear all filters action.

Preserve filters while navigating between paginated results.

Keep the filter interface compact and easy to understand.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
15. TABLE CONFIGURATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create a configuration menu inspired by modern enterprise data grids.

Allow users to customize:

- Visible columns.
- Column order.
- Column width.
- Pinned columns.
- Table density.
- Product thumbnails visibility.
- KPI cards visibility.
- Number of records per page.

Provide three density modes:

Compacta:
- 34–36px rows.

Padrão:
- 40–44px rows.

Confortável:
- 52–56px rows.

Include:

- Restaurar padrão.
- Salvar preferências.

Persist preferences per user and company using the existing application architecture.

Use scoped local storage as a fallback if appropriate.

Prevent stored preferences from bypassing current permissions.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
16. SAVED VIEWS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Implement reusable table views when supported.

Suggested default views:

- Todos os produtos.
- Estoque baixo.
- Esgotados.
- Sem categoria.
- Sem imagem.
- Produtos inativos.
- Produtos com variantes.

Allow each view to store:

- Filters.
- Sorting.
- Visible columns.
- Column order.
- Density.

The selected view should have a clear and discreet visual state.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
17. BULK ACTIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

When multiple products are selected, display a contextual selection toolbar.

Example:

"12 produtos selecionados"

Available actions may include:

- Alterar categoria.
- Atualizar preços.
- Ativar.
- Desativar.
- Exportar selecionados.
- Imprimir etiquetas.
- Excluir selecionados.

Clearly distinguish selecting the current page from selecting all filtered records.

Require appropriate confirmation for sensitive operations.

Do not introduce bulk operations without proper backend support.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
18. PAGINATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Follow the pagination style of the attached reference.

LEFT SIDE

"1–25 de 1.284 produtos"

RIGHT SIDE

- Records per page selector.
- First page.
- Previous page.
- Current page.
- Next page.
- Last page.

Use compact neutral icon buttons.

Avoid large blue pagination blocks.

Hide unnecessary navigation controls when all records fit on a single page.

Keep the footer integrated into the table container.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
19. MICROINTERACTIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Implement refined and subtle interactions.

- Row hover.
- Button hover.
- Dropdown appearance.
- Column resizing.
- Filter transitions.
- Variant expansion.
- Checkbox selection.
- Tooltip appearance.
- KPI filtering feedback.
- Copy confirmation.

Animation duration:
120–200ms.

Use smooth easing.

Avoid bouncing, exaggerated scaling and unnecessary movement.

Respect prefers-reduced-motion.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
20. LOADING, EMPTY AND ERROR STATES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Implement professional interface states.

LOADING

- Skeleton KPI cards.
- Skeleton table rows.
- Preserve the final layout dimensions.
- Avoid layout shifts.

EMPTY CATALOG

Title:
"Nenhum produto cadastrado"

Description:
"Cadastre seu primeiro produto para começar a gerenciar seu estoque."

Action:
"+ Novo produto"

EMPTY SEARCH

Title:
"Nenhum produto encontrado"

Action:
"Limpar filtros"

ERROR

- Clear and helpful error message.
- Retry action.
- Preserve current search and filters.

Never show fake products or placeholder financial information in production.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
21. RESPONSIVE DESIGN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The interface must work properly on desktop, notebook, tablet and mobile devices.

LARGE DESKTOP

- Six KPI cards in one row.
- Full table layout.
- Maximum use of available horizontal space.

NOTEBOOK

- Adapt KPI card widths.
- Maintain compact information density.
- Prioritize essential columns.
- Prevent page-level horizontal overflow.

TABLET

- Responsive KPI grid.
- Flexible toolbar.
- Horizontal scrolling contained within the table.

MOBILE

- Compact page header.
- Two KPI cards per row or accessible horizontal scrolling.
- Full-width search.
- Compact filter and configuration buttons.
- Prioritize product name, stock and selling price.
- Provide access to additional information through expandable details.
- Maintain access to all essential actions.
- Use appropriate touch target sizes.

Do not simply shrink the desktop interface.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
22. REUSABLE COMPONENT ARCHITECTURE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create a reusable data listing architecture using the existing project conventions.

Suggested components:

- DataListingPage
- DataPageHeader
- DataOverview
- MetricCard
- MiniLineChart
- MiniAreaChart
- MiniBarChart
- DataTable
- DataTableToolbar
- DataTableSearch
- DataTableFilters
- DataTableViews
- DataTableSettings
- DataTableColumnHeader
- DataTablePagination
- DataTableBulkActions
- DataTableRowActions
- DataTableSkeleton
- DataTableEmptyState
- StatusIndicator
- ExpandableRow

Reuse existing components whenever possible.

Separate generic presentation components from product-specific business logic.

The architecture must allow future implementation across:

- Produtos.
- Clientes.
- Fornecedores.
- Estoque.
- Vendas.
- Financeiro.
- Contas a pagar.
- Contas a receber.
- Movimentações.
- Relatórios.
- Funcionários.

Implement the Products page first.

Do not automatically rewrite unrelated modules during this phase.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
23. PERFORMANCE AND TECHNICAL QUALITY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Optimize for large datasets.

- Preserve server-side pagination where available.
- Use debounced search.
- Prevent redundant API requests.
- Handle stale requests correctly.
- Avoid unnecessary component renders.
- Lazy-load product images.
- Load variant details on demand when appropriate.
- Use efficient chart rendering.
- Avoid loading the entire product database into memory.
- Consider virtualization only when necessary.
- Preserve keyboard navigation.
- Maintain accessibility.
- Follow existing error-handling conventions.

Do not compromise performance for decorative effects.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
24. FINAL VALIDATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

After implementation:

1. Run the application.
2. Verify the Products page in the browser.
3. Compare the result visually with the attached reference.
4. Review typography, spacing, proportions and information density.
5. Test both light and dark themes.
6. Test different screen resolutions.
7. Test searching.
8. Test filtering.
9. Test sorting.
10. Test pagination.
11. Test column configuration.
12. Test product and variant actions.
13. Check permission restrictions.
14. Verify inventory and financial calculations.
15. Check for console errors.
16. Run existing lint, build and relevant tests.
17. Fix any regressions.
18. Perform a final visual refinement pass.

Review the implemented interface at the following resolutions when possible:

- 1920 × 1080.
- 1440 × 900.
- 1366 × 768.
- 1024 × 768.
- 390 × 844.

Do not consider the task complete solely because the application compiles.

The visual result must closely match the quality, proportions, compactness and sophistication of the attached reference.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
25. FINAL DELIVERY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

After completing the implementation, provide a report in Brazilian Portuguese containing:

- What was implemented.
- Files created and modified.
- Reusable components created.
- Existing features preserved.
- New functionality added.
- Performance improvements.
- Validation results.
- Screenshots of the final interface when available.
- Features requiring additional backend support.
- Remaining limitations.

Clearly distinguish implemented features from pending features.

Do not leave non-functional buttons, fake charts or decorative controls that simulate functionality.

FINAL DESIGN PRIORITY:

The attached screenshot is the primary visual reference.

Reproduce its visual language, compact information density, integrated statistical cards, lightweight typography, subtle borders, refined controls and professional enterprise appearance.

Adapt this visual language to Gestão Fácil's brand identity and existing business requirements.

Think like a product designer responsible for a commercial ERP used daily by thousands of businesses.

Every pixel, interaction and component should feel intentional.

Start by inspecting the existing project and then proceed with the implementation.