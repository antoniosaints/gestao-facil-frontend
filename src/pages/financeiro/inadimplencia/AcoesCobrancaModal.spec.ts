import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import AcoesCobrancaModal from './AcoesCobrancaModal.vue'
import { InadimplenciaRepository } from '@/repositories/inadimplencia-repository'
import { ClienteRepository } from '@/repositories/cliente-repository'

const mocks = vi.hoisted(() => ({ copy: vi.fn(), error: vi.fn() }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), warning: vi.fn(), error: mocks.error }) }))
vi.mock('@/composables/useMercadoPagoAccess', () => ({ useMercadoPagoAccess: () => ({ ready: ref(true), loading: ref(false), failed: ref(false), refresh: vi.fn() }) }))
vi.mock('@/repositories/inadimplencia-repository', () => ({ InadimplenciaRepository: {
  contextoCobranca: vi.fn(), gerarPix: vi.fn(), gerarPixManual: vi.fn(),
} }))
vi.mock('@/repositories/cliente-repository', () => ({ ClienteRepository: { exportarDividasPdf: vi.fn() } }))

const template = 'Olá {cliente}, CPF {cpfCliente}. Seleção {valor}; atrasado {totalAtrasado}; pago {totalPago}.'
function context() {
  return { cliente: { id: 28, nome: 'Ana', documento: '111.444.777-35' },
    totais: { totalAtrasado: 150, totalPago: 75 }, chavePix: 'pix@example.com', permitirCriacaoCobranca: true,
    parcelas: [
      { id: 1, numero: 1, valor: 50, vencimento: '2026-12-01', lancamento: { id: 7, descricao: 'Venda' } },
      { id: 2, numero: 2, valor: 80, vencimento: '2027-01-01', lancamento: { id: 7, descricao: 'Venda' } },
      { id: 3, numero: 1, valor: 100, vencimento: '2026-11-01', lancamento: { id: 8, descricao: 'Serviço' } },
    ] }
}
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-24T12:00:00Z'))
  vi.stubGlobal('navigator', { clipboard: { writeText: mocks.copy } })
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  vi.mocked(InadimplenciaRepository.contextoCobranca).mockResolvedValue(context() as any)
  vi.mocked(InadimplenciaRepository.gerarPix).mockResolvedValue({ id: 9, payload: 'gateway-pix', qrCode: 'data:image/png;base64,AA==', total: 50 })
  vi.mocked(InadimplenciaRepository.gerarPixManual).mockResolvedValue({ payload: 'manual-pix', qrCode: 'data:image/png;base64,AA==', total: 50 })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
async function setup() {
  const w = mount(AcoesCobrancaModal, {
    props: { open: true, item: { id: 7, cliente: { id: 28, nome: 'Ana' } } as any, template },
    global: { stubs: { ModalView: { template: '<div><slot /><slot name="footer" /></div>' }, AppRequirementNotice: true } },
  })
  await flushPromises()
  return { w, vm: w.vm as any }
}
describe('Ações rápidas de inadimplência', () => {
  it('seleciona atrasadas do lançamento e permite escolher todas em aberto do cliente', async () => {
    const { vm } = await setup()
    expect(vm.selected).toEqual([1])
    expect(vm.total).toBe(50)
    vm.scope = 'cliente'
    await nextTick()
    vm.selecionar('atrasadas')
    expect(vm.selected).toEqual([1, 3])
    vm.selecionar('todas')
    expect(vm.selected).toEqual([1, 2, 3])
    expect(vm.total).toBe(230)
  })
  it('gera PIX só por ação explícita, com os IDs exatos e bloqueia alteração da seleção', async () => {
    const { vm } = await setup()
    expect(InadimplenciaRepository.gerarPix).not.toHaveBeenCalled()
    await vm.gerar('gateway')
    expect(InadimplenciaRepository.gerarPix).toHaveBeenCalledWith(7, {
      inicio: '2026-12-01', fim: '2026-12-01', parcelaIds: [1], chave: expect.any(String),
    })
    vm.selecionar('todas')
    expect(vm.selected).toEqual([1])
    expect(vm.pagamentoPdf).toBe('gateway')
  })
  it('mantém a mesma chave de tentativa depois de um timeout', async () => {
    const { vm } = await setup()
    vi.mocked(InadimplenciaRepository.gerarPix).mockRejectedValueOnce(new Error('Timeout'))
    await vm.gerar('gateway')
    await vm.gerar('gateway')
    const calls = vi.mocked(InadimplenciaRepository.gerarPix).mock.calls
    expect(calls[0][1].chave).toBe(calls[1][1].chave)
  })
  it('PIX manual usa somente a chave conferida das configurações', async () => {
    const { vm } = await setup()
    await vm.gerar('manual')
    expect(InadimplenciaRepository.gerarPixManual).toHaveBeenCalledWith(7, expect.objectContaining({ parcelaIds: [1], chavePixEsperada: 'pix@example.com' }))
    expect(vm.pagamentoPdf).toBe('manual')
  })
  it('copia o template preenchido com os novos totais e o PIX, sem enviar mensagem', async () => {
    const { vm } = await setup()
    await vm.gerar('manual')
    await vm.copiar(vm.mensagem)
    const text = mocks.copy.mock.calls[0][0]
    expect(text).toContain('Ana, CPF 111.444.777-35')
    expect(text).toMatch(/atrasado R\$\s150,00; pago R\$\s75,00/)
    expect(text).toContain('manual-pix')
    expect(text).not.toContain('{')
  })
  it('vincula ao PDF o PIX gerado e permite exportar sem pagamento', async () => {
    const { vm } = await setup()
    // Uma rejeição após a chamada evita disparar download no jsdom.
    vi.mocked(ClienteRepository.exportarDividasPdf).mockRejectedValue(new Error('Download de teste'))
    await vm.gerar('gateway')
    await vm.pdf()
    expect(ClienteRepository.exportarDividasPdf).toHaveBeenLastCalledWith(28, expect.objectContaining({ parcelaIds: [1], cobrancaId: 9, incluirPixManual: false }))
    vm.pagamentoPdf = 'nenhum'
    await vm.pdf()
    expect(ClienteRepository.exportarDividasPdf).toHaveBeenLastCalledWith(28, expect.objectContaining({ cobrancaId: undefined, incluirPixManual: false }))
  })
  it('não gera PIX por gateway quando a criação está desativada', async () => {
    const { vm } = await setup()
    vm.contexto.permitirCriacaoCobranca = false
    await vm.gerar('gateway')
    expect(InadimplenciaRepository.gerarPix).not.toHaveBeenCalled()
  })
})
