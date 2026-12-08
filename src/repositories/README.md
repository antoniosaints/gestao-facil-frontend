# Repositories

## Contrato de datas do financeiro

`lancamento-repository.ts` converte os objetos `Date` de calendários para `YYYY-MM-DD` nos campos de lançamento, entrada, vencimento, pagamento e recorrência, preservando o objeto original. Os valores ISO recebidos da API continuam representando instantes; a store e os formulários usam `financialDateInput` antes de editar, e as listagens usam `formatFinancialDate` para exibir UTC-3. As seleções do calendário são serializadas com `financialDatePayload`, sem `toISOString`, para não depender do fuso do dispositivo.


## Cadastro orientado

`onboarding-repository.ts` concentra configuração pública e prévia de onboarding. `types/onboarding.ts` define perguntas, catálogo, seleções, token de catálogo e tema enviado na criação. `ContaRepository.create` aceita `onboarding` opcional em `CreateConta`; campos de preço/status/permissões nunca são enviados pelo wizard. Erro `409 ONBOARDING_CATALOG_CHANGED` deve exigir nova revisão, sem repetir automaticamente a criação.

## Papel da pasta
`repositories` encapsula o acesso HTTP ao backend. O objetivo é evitar chamadas dispersas nas páginas e concentrar contratos de API por domínio.

## Padrão atual
- Cada domínio expõe uma classe com métodos estáticos.
- Os métodos usam o cliente central de `src/utils/axios.ts`.
- O naming dominante é simples: `get`, `save`, `update`, `remove`, `status`, `getStats` e variantes por caso de uso.
- O mesmo repository pode expor ações auxiliares de detalhe, como recarregar resumo operacional, enviar mensagens vinculadas a uma ordem de serviço ou buscar datasets agregados de dashboard por período.
- No domínio de produtos, o repository também intermedia modos diferentes de listagem, como visão por produto base, visão por variante e exportações filtradas por período.

## Fluxo
- Página ou store chama o repository.
- O repository monta a rota e retorna os dados do `axios`.
- O cliente HTTP já injeta token e tenta renovação de sessão em caso de `401`.
- Quando a UI depende de dados atualizados logo após uma mutação, a store deve reutilizar o repository para recarregar o detalhe em vez de manter estado local paralelo.

## Relação com o backend

- `notas-fiscais-repository.ts` centraliza configuração, validação de API Key, emissão de NFS-e avulsa e os envios de teste. `FiscalConfig.criptografiaFiscalDisponivel` reflete apenas a presença da chave no servidor; a chave nunca é enviada ao navegador. Os métodos `emitNfseHomologacao` e `emitSaleHomologacao` usam rotas protegidas pelo ambiente salvo; NF-e/NFC-e exigem uma venda faturada e seguem para processamento assíncrono.
- As rotas seguem os domínios do backend, como `clientes`, `contas`, `vendas`, `lancamentos`, `servicos`, `arena`, `whatsapp` e `gemini`.
- `loja-repository.ts` separa chamadas internas autenticadas das rotas públicas por slug. O cliente público habilita cookies para refresh token `HttpOnly`; o access token do comprador é enviado apenas quando a operação exige identidade da loja.
- `whatsapp-repository.ts` concentra contratos do atendimento WhatsApp: instâncias, ações W-API, prévia/sincronização de webhooks por instância, conversas, mensagens, marcação de leitura e atualização de status/vínculo.
- `restaurante-repository.ts` concentra acesso/papéis, configuração, catálogo, zonas, checkout, acompanhamento por token opaco, conta pública do cliente do restaurante (telefone, perfil, endereços e histórico isolado por tenant), mesas/sessões/comandas, pontos de produção, tickets KDS e contratos de estações/regras/trabalhos de impressão do Restaurante.
- `ourive-repository.ts` concentra também a edição das informações da OS, a atualização dedicada do pagamento do cliente (`atualizarPagamentoCliente`, com total antecipado numérico e método padrão ou nulo) e o download binário dos comprovantes A4/cupom.
- Os contracts consumidos normalmente são tipados em `src/types/schemas.ts`.

## Regras
- Novas integrações HTTP devem entrar aqui, não direto em componentes.
- Reutilizar o cliente de `axios` existente para manter autenticação e tratamento de sessão.
- Se uma chamada exigir tratamento muito específico, manter o detalhe no repository e devolver uma interface previsível para a store ou página.
- Métodos de exportação e relatórios devem aceitar filtros relevantes do domínio, como período, em vez de gerar arquivos sempre com escopo global.
