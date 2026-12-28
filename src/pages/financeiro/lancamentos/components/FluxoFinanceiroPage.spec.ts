import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import FluxoFinanceiroPage from './FluxoFinanceiroPage.vue'

const lancamentoDia = {
  id: 10,
  uid: 'LAN-10',
  parcelaId: 501,
  numero: 2,
  totalParcelas: 4,
  descricao: 'Mensalidade cliente',
  categoria: 'Receitas recorrentes',
  cliente: 'Cliente Alpha',
  conta: 'Conta principal',
  valor: 129.9,
  tipo: 'RECEITA' as const,
  status: 'PENDENTE' as const,
  pago: false,
  vencimento: '2026-06-18T03:00:00.000Z',
  dataPagamento: null,
  formaPagamento: 'PIX',
  cobrancaLink: null,
  ignorado: false,
}

const resumo = {
  saldoInicialPeriodo: 0,
  receitasPrevistas: 129.9,
  despesasPrevistas: 0,
  receitasRealizadas: 0,
  despesasRealizadas: 0,
  pendenteReceber: 129.9,
  pendentePagar: 0,
  saldoAtualDia: 0,
  saldoPossivelDia: 129.9,
  dataReferenciaSaldo: '2026-06-18T03:00:00.000Z',
}

const repositoryMock = vi.hoisted(() => ({
  listarContas: vi.fn(),
  listarCategorias: vi.fn(),
  getLancamentosMensais: vi.fn(),
  estornarParcela: vi.fn(),
}))

const inadimplenciaMock = vi.hoisted(() => ({
  getConfig: vi.fn(),
}))
const confirmMock = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: confirmMock }) }))

vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: repositoryMock,
}))

vi.mock('@/repositories/inadimplencia-repository', () => ({
  InadimplenciaRepository: inadimplenciaMock,
}))

vi.mock('vue-toastification', () => ({
  useToast: () => ({
    error: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
  }),
}))

vi.mock('@/hooks/links', () => ({
  goBack: vi.fn(),
  goTo: vi.fn(),
}))

vi.mock('@/composables/useSocketEvent', () => ({
  useSocketEvent: vi.fn(),
}))

const passthrough = { template: '<div><slot /></div>' }
const buttonStub = { template: '<button><slot /></button>' }
const modalViewStub = {
  props: ['open', 'title'],
  template: '<section v-if="open" data-testid="quick-summary"><h2>{{ title }}</h2><slot /></section>',
}

async function mountPage() {
  const wrapper = mount(FluxoFinanceiroPage, {
    props: {
      title: 'Acompanhamento financeiro',
      description: 'Resumo do fluxo',
      mode: 'all',
    },
    global: {
      plugins: [createPinia()],
      directives: { tooltip: {} },
      stubs: {
        Badge: passthrough,
        Button: buttonStub,
        Card: passthrough,
        CardContent: passthrough,
        CardHeader: passthrough,
        CardTitle: passthrough,
        ClientesModal: true,
        DropdownMenu: passthrough,
        DropdownMenuContent: passthrough,
        DropdownMenuItem: passthrough,
        DropdownMenuTrigger: passthrough,
        FinanceiroCalendario: true,
        FormularioEfertivar: true,
        GerarCobranca: true,
        Input: true,
        LancamentoModal: true,
        ModalParcela: true,
        ModalView: modalViewStub,
        MobileBottomBar: passthrough,
        RouterLink: {
          props: ['to'],
          template: '<a><slot /></a>',
        },
        Select: passthrough,
        SelectContent: passthrough,
        SelectItem: passthrough,
        SelectTrigger: passthrough,
        SelectValue: true,
        Tabs: passthrough,
        TabsContent: passthrough,
        TabsList: passthrough,
        TabsTrigger: passthrough,
      },
    },
  })

  await flushPromises()
  return wrapper
}

describe('FluxoFinanceiroPage', () => {
  beforeEach(() => {
    confirmMock.mockReset().mockResolvedValue(true)
    repositoryMock.estornarParcela.mockClear()
    setActivePinia(createPinia())
    repositoryMock.listarContas.mockResolvedValue({ data: [] })
    repositoryMock.listarCategorias.mockResolvedValue({ data: [] })
    inadimplenciaMock.getConfig.mockResolvedValue({ mensagemModelo: '' })
    repositoryMock.getLancamentosMensais.mockResolvedValue({
      data: {
        dias: [
          {
            dia: '2026-06-18T03:00:00.000Z',
            entradasPrevistas: 129.9,
            saidasPrevistas: 0,
            entradasRealizadas: 0,
            saidasRealizadas: 0,
            saldoRealizado: 0,
            saldoPrevisto: 129.9,
            lancamentos: [lancamentoDia],
          },
        ],
        resumo,
      },
    })
    repositoryMock.estornarParcela.mockResolvedValue({})
  })

  it('opens the quick parcel summary when clicking a launch row', async () => {
    repositoryMock.getLancamentosMensais.mockResolvedValueOnce({
      data: {
        dias: [{
          dia: '2026-06-18T03:00:00.000Z',
          lancamentos: [lancamentoDia, { ...lancamentoDia, parcelaId: 502, numero: 1, totalParcelas: 1 }],
        }],
        resumo,
      },
    })
    const wrapper = await mountPage()

    expect(wrapper.get('[data-testid="lancamento-row-501"]').text()).toContain('Parcela 2 de 4')
    expect(wrapper.get('[data-testid="lancamento-row-502"]').text()).toContain('À vista')

    await wrapper.get('[data-testid="lancamento-row-501"]').trigger('click')

    expect(wrapper.get('[data-testid="quick-summary"]').text()).toContain('Mensalidade cliente')
    expect(wrapper.get('[data-testid="quick-summary"]').text()).toContain('Conta principal')
    expect(wrapper.get('[data-testid="quick-summary"]').text()).toContain('Parcela 2 de 4')
    await wrapper.get('[data-testid="lancamento-row-502"]').trigger('click')
    expect(wrapper.get('[data-testid="quick-summary"]').text()).toContain('À vista')
    expect(wrapper.get('[data-testid="quick-summary"]').text()).not.toContain('Parcela 1 de 1')
  })

  it('confirma o estorno por AlertDialog e não envia ao cancelar', async () => {
    const wrapper = await mountPage()
    confirmMock.mockResolvedValueOnce(false)
    await (wrapper.vm as any).estornarParcela(501)
    expect(confirmMock).toHaveBeenCalledWith(expect.objectContaining({ variant: 'alert-dialog', title: 'Estornar parcela' }))
    expect(repositoryMock.estornarParcela).not.toHaveBeenCalled()
    await (wrapper.vm as any).estornarParcela(501)
    expect(repositoryMock.estornarParcela).toHaveBeenCalledExactlyOnceWith(501)
    wrapper.unmount()
  })

  it('does not open the quick summary when clicking a row action', async () => {
    const wrapper = await mountPage()

    await wrapper.get('[data-testid="editar-parcela-501"]').trigger('click')

    expect(wrapper.find('[data-testid="quick-summary"]').exists()).toBe(false)
  })

  it('identifica a conta fora dos cálculos e mantém os dados da parcela acessíveis', async () => {
    repositoryMock.getLancamentosMensais.mockResolvedValueOnce({
      data: {
        dias: [{
          dia: '2026-06-18T03:00:00.000Z',
          entradasPrevistas: 0,
          saidasPrevistas: 0,
          entradasRealizadas: 0,
          saidasRealizadas: 0,
          saldoRealizado: 0,
          saldoPrevisto: 0,
          lancamentos: [{ ...lancamentoDia, contaIgnoradaNosCalculos: true }],
        }],
        resumo: { ...resumo, receitasPrevistas: 0, pendenteReceber: 0 },
      },
    })

    const wrapper = await mountPage()
    const row = wrapper.get('[data-testid="lancamento-row-501"]')
    expect(row.text()).toContain('Conta fora dos cálculos')
    await row.trigger('click')
    const details = wrapper.get('[data-testid="quick-summary"]')
    expect(details.text()).toContain('Esta parcela compõe o saldo da conta quando paga')
    expect(details.text()).toContain('Mensalidade cliente')
  })

  it('mantém parcelas ignoradas visíveis e identificadas', async () => {
    repositoryMock.getLancamentosMensais.mockResolvedValueOnce({
      data: {
        dias: [{
          dia: '2026-06-18T03:00:00.000Z',
          entradasPrevistas: 0,
          saidasPrevistas: 0,
          entradasRealizadas: 0,
          saidasRealizadas: 0,
          saldoRealizado: 0,
          saldoPrevisto: 0,
          lancamentos: [{ ...lancamentoDia, ignorado: true }],
        }],
        resumo: { ...resumo, receitasPrevistas: 0, pendenteReceber: 0 },
      },
    })

    const wrapper = await mountPage()
    expect(wrapper.get('[data-testid="lancamento-row-501"]').text()).toContain('Ignorado')
    expect(wrapper.get('[data-testid="lancamento-row-501"]').find('.line-through').exists()).toBe(true)
  })
})
