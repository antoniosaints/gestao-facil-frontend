import { createApp, h } from 'vue'
import App from './App.vue'
import { productFixture } from './productFixture'
import { inadimplenciaFixture } from './inadimplenciaFixture'
import { accountFixture } from './accountFixture'
import { emprestimoFixture } from './emprestimoFixture'
import { dashboardFixture } from './dashboardFixture'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createWebHashHistory } from 'vue-router'
import Toast from 'vue-toastification'
import VueDatePicker from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import 'vue-toastification/dist/index.css'
import '../../src/assets/main.css'
import '../../src/assets/style.css'
import '../../src/assets/operations.css'
import http from '../../src/utils/axios'
import { useUiStore } from '../../src/stores/ui/uiStore'
import { vTooltip } from '../../src/directives/tooltip'

const score = {
  valor: 72,
  faixa: 'BOM',
  totalReceber: 1850,
  totalVencido: 350,
  maiorAtrasoDias: 11,
  parcelasVencidas: 1,
  pagamentosAvaliados: 12,
  pagamentosEmAtraso: 2,
  mesesComAtraso: 2,
  pontualidade: 83,
  atualizadoEm: '2026-12-21T12:00:00Z',
}
const cliente = {
  id: 28,
  Uid: 'CLI_DEMO28',
  nome: 'Mariana Costa',
  tipo: 'CLIENTE',
  status: 'ATIVO',
  email: 'mariana@example.com',
  telefone: '(11) 99999-0000',
  cidade: 'São Paulo',
  estado: 'SP',
  documento: 'Não informado',
  endereco: 'Rua das Flores',
  numero: '120',
  bairro: 'Centro',
  cep: '01000-000',
  createdAt: '2025-06-10T12:00:00Z',
  observacaos: 'Prefere contato no período da tarde.',
  score,
}
const financeiro = {
  recebido: 12800,
  pago: 950,
  pendenteReceber: 1850,
  pendentePagar: 450,
  mes: { referencia: '2026-12', receber: 1350, pagar: 450 },
  evolucao: [900, 1500, 1200, 2100, 1700, 2400].map((value, i) => ({
    mes: `2026-${String(7 + i).padStart(2, '0')}`,
    previstoReceber: value,
    previstoPagar: [100, 250, 0, 300, 200, 450][i],
    recebido: [900, 1400, 1200, 2000, 1700, 1050][i],
    pago: [100, 200, 0, 300, 200, 150][i],
  })),
  proximosVencimentos: [
    {
      id: 1,
      descricao: 'Parcela de consultoria',
      tipo: 'RECEITA',
      vencimento: '2026-12-10',
      valor: 350,
      atrasada: true,
    },
    {
      id: 2,
      descricao: 'Contrato de manutenção',
      tipo: 'RECEITA',
      vencimento: '2026-12-28',
      valor: 1000,
      atrasada: false,
    },
    {
      id: 3,
      descricao: 'Reembolso de materiais',
      tipo: 'DESPESA',
      vencimento: '2026-12-30',
      valor: 450,
      atrasada: false,
    },
  ],
}
const list = [
  cliente,
  {
    ...cliente,
    id: 29,
    Uid: 'CLI_DEMO29',
    nome: 'Carlos Mendes',
    score: {
      ...score,
      valor: 100,
      faixa: 'EXCELENTE',
      totalReceber: 500,
      totalVencido: 0,
      maiorAtrasoDias: 0,
    },
  },
  {
    ...cliente,
    id: 30,
    Uid: 'CLI_DEMO30',
    nome: 'Novo cliente',
    score: {
      ...score,
      valor: 50,
      faixa: 'SEM_HISTORICO',
      pagamentosAvaliados: 0,
      totalReceber: 0,
      totalVencido: 0,
      maiorAtrasoDias: 0,
    },
  },
]
list.push(
  { ...cliente, id: 35, Uid: 'CLI_DEMO35', nome: 'Fornecedor de materiais', tipo: 'FORNECEDOR' },
  {
    ...cliente,
    id: 36,
    Uid: 'CLI_DEMO36',
    nome: 'Fornecedor inativo',
    tipo: 'FORNECEDOR',
    status: 'INATIVO',
  },
  { ...cliente, id: 37, Uid: 'CLI_DEMO37', nome: 'Cadastro bloqueado', status: 'BLOQUEADO' },
)
const clienteSemContato = {
  ...cliente,
  id: 34,
  Uid: 'CLI_DEMO34',
  nome: 'Cliente de exemplo',
  email: '',
  telefone: '',
  cidade: '',
  estado: '',
  endereco: '',
  numero: '',
  bairro: '',
  cep: '',
  observacaos: '',
  createdAt: '2025-10-10T12:00:00Z',
}
const cobrancaQa = new URLSearchParams(window.location.search).get('cobrancaQa') === '1'
const categoriasFinanceiro = [
  { id: 1, nome: 'Serviços' },
  { id: 2, nome: 'Compras' },
  { id: 3, nome: 'Salário' },
]
const nomesFinanceiro = [
  'Mensalidade',
  'Venda de serviço',
  'Salário',
  'Coordenação',
  'Curso',
  'Ajuste de saldo',
  'Cadeira',
  'Monitor',
  'Outros',
  'Parcela da moto',
  'Reserva',
  'Consultoria',
]
const financeiroRows = nomesFinanceiro.map((descricao, index) => {
  const tipo = index < 4 || index === 5 || index === 11 ? 'RECEITA' : 'DESPESA'
  const valor = [320, 110, 692.4, 240, 100, 2, 65.3, 60.75, 54.88, 244, 150, 300][index]
  const parcelas = Array.from({ length: index === 4 ? 4 : 1 }, (_, i) => ({
    id: index * 10 + i + 1,
    numero: i + 1,
    valor,
    vencimento: `2026-12-${String(20 + i).padStart(2, '0')}T03:00:00Z`,
    pago: index !== 4 || i < 3,
    dataPagamento: index !== 4 || i < 3 ? '2026-12-21T15:00:00Z' : null,
    valorPago: index !== 4 || i < 3 ? valor : null,
    ignorado: false,
    cartaoVinculo: [4, 7].includes(index) ? { fatura: { id: 100 + index, referencia: '2026-12', vencimento: '2026-12-25T03:00:00Z', paga: index === 7, cartao: { id: 1, nome: 'Cartão de demonstração', final: '1234', cor: '#2563eb' } } } : null,
    CobrancasFinanceiras: [],
  }))
  return {
    id: index + 1,
    Uid: `FIN_QA${index + 1}`,
    descricao,
    tipo,
    status: index === 4 ? 'PARCIAL' : 'PAGO',
    recorrente: index === 4,
    recorrencia: null,
    ignorado: false,
    origemSistema: 'MANUAL',
    dataLancamento: '2026-12-21T03:00:00Z',
    valorTotal: parcelas.reduce((sum, p) => sum + p.valor, 0),
    valorBruto: valor,
    desconto: 0,
    formaPagamento: [4, 6, 7].includes(index) ? 'CREDITO' : 'PIX',
    categoriaId: index === 2 ? 3 : tipo === 'RECEITA' ? 1 : 2,
    categoria: categoriasFinanceiro[index === 2 ? 2 : tipo === 'RECEITA' ? 0 : 1],
    parcelas,
    clienteId: 28,
    cliente,
    contasFinanceiroId: null,
    vendaId: null,
  }
})
const lancamentoDetalheQa = {
  ...financeiroRows[4],
  id: 70,
  Uid: 'FIN_DEMO70',
  descricao: 'Mensalidade · Gestão Fácil · Galeria de demonstração',
  tipo: 'RECEITA',
  status: 'PARCIAL',
  createdAt: '2026-07-16T22:36:00Z',
  dataLancamento: '2026-07-16T03:00:00Z',
  categoria: { id: 1, nome: 'Mensalidade do sistema' },
  contasFinanceiroId: 1,
  ContasFinanceiro: { id: 1, nome: 'Conta de demonstração' },
  recorrencia: {
    ativo: true,
    frequencia: 'MENSAL',
    valorParcela: 70,
    proximoVencimento: '2026-10-16T03:00:00Z',
    dataInicio: '2026-07-16T03:00:00Z',
    dataFim: null,
    minimoGerado: 2,
    maximoEmAberto: 2,
    totalGerado: 3,
    geracaoAutomatica: false,
  },
  parcelas: [7, 8, 9].map((mes, i) => ({
    id: 700 + i,
    numero: i + 1,
    valor: 70,
    valorPago: i === 0 ? 70 : null,
    pago: i === 0,
    vencimento: `2026-${String(mes).padStart(2, '0')}-16T03:00:00Z`,
    dataPagamento: i === 0 ? '2026-07-16T15:00:00Z' : null,
    formaPagamento: 'PIX',
    CobrancasFinanceiras: i === 1 ? [{ externalLink: 'https://example.invalid/cobranca' }] : [],
  })),
}
const cobrancasListaQa = [
  {
    id: 801,
    idCobranca: '13556261357',
    Uid: 'COB_QA801',
    status: 'EFETIVADO',
    valor: 70,
    gateway: 'mercadopago',
    observacao: 'Cobrança paga · demonstração',
    externalLink: 'https://example.invalid/pago',
    dataVencimento: '2026-12-22T03:00:00Z',
  },
  {
    id: 802,
    idCobranca: 'CCP_8798a01b-ef19-4132-af4a-ef7e9ddf1de7',
    Uid: 'CCP_8798a01b-ef19-4132-af4a-ef7e9ddf1de7',
    status: 'PENDENTE',
    valor: 200,
    gateway: 'mercadopago',
    observacao: 'Link de checkout · demonstração',
    externalLink: null,
    dataVencimento: '2026-12-22T03:00:00Z',
  },
  {
    id: 803,
    idCobranca: '13556261358',
    Uid: 'COB_QA803',
    status: 'PENDENTE',
    valor: 90,
    gateway: 'mercadopago',
    observacao: 'Pagamento PIX pendente · demonstração',
    externalLink: 'https://example.invalid/pix',
    pixCopiaCola: 'PIX_SIMULADO',
    dataVencimento: '2026-12-22T03:00:00Z',
  },
]
const cobrancasListaQaAtiva = new URLSearchParams(window.location.search).get('cobrancasQa') === '1'
const exclusoesQa = new URLSearchParams(window.location.search).get('exclusoesQa') === '1'
const dividasQa = Array.from({ length: 14 }, (_, index) => ({
  id: index + 1,
  Uid: `PAR_QA${index + 1}`,
  numero: index + 1,
  valor: index === 0 ? 350 : 100,
  descricao: `Mensalidade ${index + 1}`,
  vencimento: `2026-${index < 12 ? '12' : '11'}-${String((index % 12) + 10).padStart(2, '0')}T03:00:00Z`,
  lancamento: {
    id: index + 100,
    Uid: `FIN_QA${index + 1}`,
    descricao: index === 0 ? 'Contrato de consultoria' : `Manutenção mensal ${index + 1}`,
  },
}))
const cobrancasAvulsasQa: any[] = []
http.defaults.adapter = async (config) => {
  const url = config.url || ''
  if (config.method !== 'get') {
    if (cobrancaQa && url === '/lancamentos/cobrancas/cobrar') {
      const payload = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
      cobrancasAvulsasQa.push({
        id: 900 + cobrancasAvulsasQa.length,
        idCobranca: `QA_AVULSA_${cobrancasAvulsasQa.length + 1}`,
        Uid: `COB_AVULSA_${cobrancasAvulsasQa.length + 1}`,
        clienteId: payload.clienteId,
        Cliente: payload.clienteId ? { id: payload.clienteId, nome: cliente.nome } : null,
        gateway: payload.gateway,
        valor: payload.value,
        status: 'PENDENTE',
        observacao: `Simulada para cliente #${payload.clienteId}`,
        dataVencimento: new Date().toISOString(),
      })
      return {
        data: { data: { paymentLink: 'https://example.invalid/cobranca-simulada' } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    if (
      cobrancasListaQaAtiva &&
      config.method === 'delete' &&
      url === '/lancamentos/cobrancas/deletar/802'
    ) {
      const index = cobrancasListaQa.findIndex((row) => row.id === 802)
      if (index !== -1) cobrancasListaQa.splice(index, 1)
      return {
        data: { message: 'Link fictício excluído.' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    if (exclusoesQa && config.method === 'delete' && /^\/lancamentos\/\d+$/.test(url)) {
      const id = Number(url.split('/').at(-1))
      const index = financeiroRows.findIndex((row) => row.id === id)
      if (index !== -1) financeiroRows.splice(index, 1)
      return {
        data: { message: 'Lançamento fictício excluído.' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    if (cobrancaQa && /\/clientes\/\d+\/cobrancas-periodo$/.test(url)) {
      const payload = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
      const total = dividasQa
        .filter((p) => payload.parcelaIds.includes(p.id))
        .reduce((sum, p) => sum + p.valor, 0)
      return {
        data: {
          data: {
            selecaoChave: `qa:${payload.chave}`,
            paymentLink: 'https://example.invalid/pagamento-simulado',
            total,
            vencimento: '2026-12-23T15:00:00Z',
          },
        },
        status: 201,
        statusText: 'Created',
        headers: {},
        config,
      }
    }
    throw new Error('Prévia de QA: gravações desativadas.')
  }
  let data: any = {
    data: [],
    results: [],
    pagination: { total: 0, page: 1, limit: 10, totalPages: 1 },
    page: 1,
    total: 0,
    totalPages: 1,
  }
  const produtoQa = productFixture(url, config.params)
  const inadimplenciaQa = inadimplenciaFixture(url, config.params)
  const contaQa = accountFixture(url, config.params)
  const emprestimoQa = emprestimoFixture(url, config.params)
  const dashboardQa = location.hash.includes('/dashboard-financeiro') ? dashboardFixture(url, config.params) : null
  if (dashboardQa) data = dashboardQa
  else if (produtoQa) data = produtoQa
  else if (inadimplenciaQa) data = inadimplenciaQa
  else if (contaQa) data = contaQa
  else if (emprestimoQa) data = emprestimoQa
  else if (url.startsWith('/lancamentos/cobrancas/lista/')) {
    const chargeRows = [...cobrancasListaQa, ...cobrancasAvulsasQa].filter(
      (row) => !config.params?.clienteId || row.clienteId === Number(config.params.clienteId),
    )
    data = {
      data: chargeRows,
      page: 1,
      pageSize: 10,
      total: chargeRows.length,
      totalPages: 1,
      pagination: { page: 1, totalPages: 1, total: chargeRows.length },
    }
  } else if (/^\/lancamentos\/7[012]$/.test(url)) {
    const quitado = url.endsWith('/72')
    const despesa = url.endsWith('/71')
    data = {
      data: {
        ...lancamentoDetalheQa,
        tipo: despesa ? 'DESPESA' : 'RECEITA',
        status: quitado ? 'PAGO' : 'PARCIAL',
        parcelas: lancamentoDetalheQa.parcelas.map((parcela) => ({
          ...parcela,
          pago: quitado || parcela.pago,
          valorPago: quitado ? 70 : parcela.valorPago,
          vencimento: despesa && !parcela.pago ? '2099-01-16T03:00:00Z' : parcela.vencimento,
        })),
      },
    }
  } else if (url === '/lancamentos/categorias') {
    data = { data: categoriasFinanceiro }
  } else if (url === '/lancamentos/getDataTable' || url === '/lancamentos/mobile/data' || url === '/lancamentos/parcelas/tabela') {
    const params = config.params || {}
    const rows = financeiroRows.filter(
      (row) =>
        (!params.tipo || params.tipo === 'TODOS' || row.tipo === params.tipo) &&
        (!params.status || params.status === 'TODOS' || row.status === params.status) &&
        (!params.categoriaId || row.categoriaId === Number(params.categoriaId)) &&
        (!params.search ||
          row.descricao.toLowerCase().includes(String(params.search).toLowerCase())),
    )
    const page = Number(params.page || 1),
      pageSize = Number(params.pageSize || 10)
    const listingRows = url === '/lancamentos/parcelas/tabela' ? rows.flatMap(row => row.parcelas.map(parcela => ({
      ...parcela, lancamentoId: row.id, descricao: row.descricao, descricaoParcela: null,
      totalParcelas: row.parcelas.length, modalidade: row.recorrente ? 'PARCELADO' : 'AVISTA',
      categoriaId: row.categoriaId, categoria: row.categoria, tipo: row.tipo,
      status: parcela.pago ? 'PAGO' : 'PENDENTE', clienteId: row.clienteId, cliente: row.cliente,
      contaFinanceira: null, contasFinanceiroId: row.contasFinanceiroId,
    }))) : rows
    data = {
      data: listingRows.slice((page - 1) * pageSize, page * pageSize),
      total: listingRows.length,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(listingRows.length / pageSize)),
      ...(url === '/lancamentos/mobile/data' ? { pagination: {
        page, totalPages: Math.max(1, Math.ceil(listingRows.length / pageSize)),
        total: listingRows.length, pageSize,
      } } : {}),
    }
  } else if (cobrancaQa && url === '/contas/parametros') {
    data = { data: { chavePix: 'financeiro@example.com' } }
  } else if (url.endsWith('/dividas-periodo')) {
    const params = config.params || {}
    const rows = dividasQa.filter(
      (p) =>
        p.vencimento.slice(0, 10) >= params.inicio &&
        p.vencimento.slice(0, 10) <= params.fim &&
        (!params.search || p.lancamento.descricao.includes(params.search)),
    )
    const size = Number(params.pageSize || 10),
      page = Number(params.page || 1)
    data = {
      data: rows.slice((page - 1) * size, page * size),
      total: rows.length,
      page,
      pageSize: size,
      totalPages: Math.max(1, Math.ceil(rows.length / size)),
    }
  } else if (cobrancaQa && url === '/contas/integracoes/mercadopago/status') {
    data = { data: { modo: 'OAUTH' } }
  } else if (url.includes('/estatisticas')) {
    const empty = url.startsWith('/clientes/34/')
    data = {
      data: {
        cliente: empty ? clienteSemContato : cliente,
        score: empty
          ? {
              ...score,
              valor: 18,
              faixa: 'CRITICO',
              totalReceber: 1000,
              totalVencido: 1000,
              maiorAtrasoDias: 138,
              parcelasVencidas: 5,
              pagamentosAvaliados: 0,
              pagamentosEmAtraso: 0,
              mesesComAtraso: 5,
              pontualidade: null,
            }
          : score,
        financeiro: empty
          ? {
              ...financeiro,
              recebido: 0,
              pago: 0,
              pendenteReceber: 1000,
              pendentePagar: 0,
              mes: { referencia: '2026-12', receber: 200, pagar: 0 },
              evolucao: financeiro.evolucao.map((mes, index) => ({
                ...mes,
                previstoReceber: index === 0 ? 0 : 200,
                previstoPagar: 0,
                recebido: 0,
                pago: 0,
              })),
              proximosVencimentos: Array.from({ length: 5 }, (_, index) => ({
                id: index + 20,
                descricao: `Parcela ${index + 1}`,
                tipo: 'RECEITA',
                vencimento: `2026-${String(index + 8).padStart(2, '0')}-05`,
                valor: 200,
                atrasada: true,
              })),
            }
          : financeiro,
        vendas: {
          total: empty ? 0 : 18400,
          quantidade: empty ? 0 : 16,
          lucroEstimado: empty ? 0 : 6200,
        },
        os: { total: empty ? 0 : 3800, quantidade: empty ? 0 : 5 },
        whatsapp: { ativo: false, instancias: [] },
      },
    }
  } else if (url.startsWith('/clientes/select2')) {
    const selected =
      new URL(url, 'http://localhost').searchParams.get('id') === '34' ? clienteSemContato : cliente
    data = { results: [{ id: selected.id, label: selected.nome }] }
  } else if (url.includes('select2')) data = { results: [] }
  else if (url === '/clientes/indicadores/listagem') {
    data = {
      total: list.length,
      groups: ['CLIENTE', 'FORNECEDOR', 'ATIVO', 'INATIVO', 'BLOQUEADO'].map((key) => ({
        key,
        count: list.filter((row) => row.tipo === key || row.status === key).length,
      })),
    }
  } else if (url === '/clientes/getDataTable' || url === '/clientes/mobile') {
    const search = String(config.params?.search || '')
      .trim()
      .toLowerCase()
    const rows = list.filter(
      (row) =>
        (!config.params?.tipo || row.tipo === config.params.tipo) &&
        (!config.params?.status || row.status === config.params.status) &&
        (!search ||
          [row.nome, row.Uid, row.documento].some((value) => value.toLowerCase().includes(search))),
    )
    if (config.params?.sortBy === 'score') {
      const direction = config.params.order === 'desc' ? -1 : 1
      rows.sort((a, b) => direction * (a.score.valor - b.score.valor) || a.id - b.id)
    }
    data = {
      data: rows,
      page: 1,
      pageSize: 10,
      total: rows.length,
      totalPages: 1,
      pagination: { total: rows.length, page: 1, limit: 10, totalPages: 1 },
    }
  } else if (/^\/clientes\/\d+$/.test(url))
    data = { data: url.endsWith('/34') ? clienteSemContato : cliente }
  else if (url.includes('config')) data = { data: {} }
  return { data, status: 200, statusText: 'OK', headers: {}, config }
}
const pinia = createPinia()
setActivePinia(pinia)
const ui = useUiStore()
ui.usuarioLogged = { id: 1, permissao: 'admin', superAdmin: false } as any
for (const permission of Object.values(ui.permissoes)) {
  if (permission && typeof permission === 'object')
    Object.assign(permission, {
      visualizar: true,
      criar: true,
      editar: true,
      excluir: true,
      painel: true,
    })
}
ui.permissoes.admin = true
ui.appModulesLoaded = true
if (location.hash.includes('/dashboard-financeiro')) ui.visibleMenuKeys = new URLSearchParams(location.search).has('resumosQa') ? ['financeiro', 'servicos'] : ['financeiro']
if (cobrancaQa) ui.appModules['mercado-pago'] = true
const { default: Details } = await import('../../src/pages/clientes/DetalhesCliente.vue')
const { default: Home } = await import('../../src/pages/clientes/Home.vue')
const { default: FinanceiroHome } = await import('../../src/pages/financeiro/lancamentos/Home.vue')
const { default: FinanceiroDetalhes } = await import(
  '../../src/pages/financeiro/lancamentos/Detalhes.vue'
)
const { default: CobrancasHome } = await import('../../src/pages/financeiro/cobrancas/Home.vue')
const { default: InadimplenciaHome } = await import('../../src/pages/financeiro/inadimplencia/Home.vue')
const { default: ContaDetalhes } = await import('../../src/pages/financeiro/contas/Detalhes.vue')
const { default: ProdutoDetalhes } = await import(
  '../../src/pages/produtos/others/DetalhesProduto.vue'
)
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/financeiro/inadimplencia', name: 'inadimplencia-qa', component: InadimplenciaHome },
    { path: '/produtos/detalhes', name: 'produtos-detalhes', component: ProdutoDetalhes },
    {
      path: '/produtos',
      name: 'produtos-tabela',
      component: { template: '<p>Produtos · prévia</p>' },
    },
    { path: '/', redirect: '/clientes/28' },
    { path: '/tooltips', component: () => import('./TooltipPreview.vue') },
    { path: '/estornos', component: () => import('./EstornoPreview.vue') },
    { path: '/dashboard-financeiro', component: () => import('../../src/pages/dashboard/Dashboard.vue') },
    { path: '/financeiro/contas/:id', name: 'financeiro-conta-detalhes', component: ContaDetalhes },
    { path: '/financeiro/emprestimos', name: 'financeiro-emprestimos', component: () => import('../../src/pages/financeiro/emprestimos/Home.vue') },
    { path: '/emprestimo', name: 'emprestimo-publico', component: { template: '<p>Link público sintético · prévia sem pagamento</p>' } },
    {
      path: '/financeiro/contas',
      name: 'financeiro-contas',
      component: { template: '<p>Contas financeiras · prévia</p>' },
    },
    { path: '/clientes', name: 'clientes-tabela', component: Home },
    { path: '/financeiro', name: 'financeiro-qa', component: FinanceiroHome },
    { path: '/cobrancas', name: 'cobrancas-qa', component: CobrancasHome },
    { path: '/financeiro/detalhes', name: 'financeiro-detalhes-qa', component: FinanceiroDetalhes },
    { path: '/clientes/:id', name: 'clientes-detalhes', component: Details },
    { path: '/apps', name: 'loja-home', component: { render: () => h('p', 'App Store · prévia') } },
    { path: '/:pathMatch(.*)*', component: { template: '<div>Destino de navegação</div>' } },
  ],
})
createApp(App)
  .use(pinia)
  .use(router)
  .use(Toast)
  .component('DatePicker', VueDatePicker)
  .directive('tooltip', vTooltip)
  .mount('#app')
