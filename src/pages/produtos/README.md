# Detalhes do produto

`others/DetalhesProduto.vue` segue a estrutura de perfil usada em clientes e contas financeiras: cabeçalho com identidade e abas, resumo na área principal e dados cadastrais na lateral. Os cards e o avatar não têm sombra ou brilho.

- **Cabeçalho:** voltar, atualizar, editar produto, criar variante, selecionar variante, repor, descartar, gerar etiquetas, editar variante e os três relatórios existentes (movimentações, vendas e lucro).
- **Detalhes:** valor em estoque, estoque atual, faturamento, lucro e margem; entradas, saídas, reposições e seus valores; preços de venda e compra e markup. Quantidades usam a unidade da variante selecionada.
- **Lateral:** identificação, situação, estoque mínimo, descrição completa e regras da variante; nome, categoria, quantidade de variantes, estoque total e descrição do produto base, com edição e exclusão disponíveis.
- **Variantes:** tabela com os campos e ações de cada variante; focar uma linha abre Detalhes e atualiza a seleção.
- **Analytics:** mantém os filtros, gráficos, atualização e exportação PDF existentes, com seu próprio escopo de produto ou variante.

A seleção permanece em `varianteId` na URL. O resumo é da variante selecionada e considera movimentações concluídas; o estoque total do produto é apresentado separadamente. Carregamentos cancelados ou atrasados não substituem os dados de outra variante.

## Validação

`DetalhesProduto.spec.ts` cobre carregamento e atualização, cancelamento de consultas, preservação dos campos e destino das ações após trocar a variante.

A prévia `npm run qa:clientes`, em `/#/produtos/detalhes?id=41`, usa dados fictícios e bloqueia gravações. Inclui variantes com estoque positivo e zerado e os controles de tema claro, escuro e baixa cor.
