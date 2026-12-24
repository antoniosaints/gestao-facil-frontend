import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import ClienteCobrancaPeriodo from './ClienteCobrancaPeriodo.vue'
import { ClienteRepository } from '@/repositories/cliente-repository'
import { ContaRepository } from '@/repositories/conta-repository'
import type { DividaCliente } from '@/types/clienteCobranca'
import { Select } from '@/components/ui/select'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'

const access = vi.hoisted(() => ({ ready: true }))
vi.mock('@/composables/useMercadoPagoAccess', () => ({
  useMercadoPagoAccess: () => ({
    ready: ref(access.ready),
    loading: ref(false),
    failed: ref(false),
    refresh: vi.fn(),
  }),
}))
vi.mock('vue-toastification', () => ({
  useToast: () => ({ success: vi.fn(), warning: vi.fn(), error: vi.fn() }),
}))
vi.mock('@/repositories/cliente-repository', () => ({
  ClienteRepository: { gerarLinkPeriodo: vi.fn(), exportarDividasPdf: vi.fn() },
}))
vi.mock('@/repositories/conta-repository', () => ({ ContaRepository: { getParametros: vi.fn() } }))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
const debts: DividaCliente[] = [1, 2].map((id) => ({
  id,
  Uid: `PAR_${id}`,
  numero: id,
  valor: id === 1 ? 100 : 50,
  vencimento: '2026-12-10',
  lancamento: { id: 10, Uid: 'FIN_10', descricao: 'Mensalidade' },
}))
const Table = defineComponent({
  props: ['columns', 'filters', 'api'],
  setup(props) {
    return () =>
      h(
        'div',
        debts.map((row) => h('div', [props.columns[0].cell({ row: { original: row } })])),
      )
  },
})
const Modal = defineComponent({
  props: ['open'],
  setup(props, { slots }) {
    return () => (props.open ? h('div', [slots.default?.(), slots.footer?.()]) : null)
  },
})
const stubs = {
  ModalView: Modal,
  DataTable: Table,
  Calendarpicker: true,
  AppRequirementNotice: true,
}
beforeEach(() => {
  vi.resetAllMocks()
  access.ready = true
  vi.mocked(ContaRepository.getParametros).mockResolvedValue({
    data: { chavePix: 'financeiro@example.com' },
  } as any)
  vi.mocked(ClienteRepository.gerarLinkPeriodo).mockResolvedValue({
    selecaoChave: '28:checkout-demo',
    paymentLink: 'https://example.com/pix',
    total: 150,
    vencimento: '2026-12-23T15:00:00Z',
  })
})
async function render(canGenerate = true) {
  const wrapper = mount(ClienteCobrancaPeriodo, {
    props: { open: false, clienteId: 28, clienteNome: 'Cliente de teste', canGenerate },
    global: { stubs },
  })
  await wrapper.setProps({ open: true })
  await flushPromises()
  return wrapper
}
async function click(wrapper: any, label: string) {
  await wrapper
    .findAll('button')
    .find((button: any) => button.text() === label)!
    .trigger('click')
  await flushPromises()
}
it('seleciona valores explícitos e envia o período por vencimento', async () => {
  const wrapper = await render()
  expect(
    wrapper
      .findAll('button')
      .find((b) => b.text() === 'Gerar link de pagamento')!
      .attributes('disabled'),
  ).toBeDefined()
  await wrapper.get('[aria-label="Selecionar parcela 1"]').trigger('click')
  await click(wrapper, 'Gerar link de pagamento')
  expect(ClienteRepository.gerarLinkPeriodo).toHaveBeenCalledWith(
    28,
    expect.objectContaining({
      parcelaIds: [1],
      chave: expect.any(String),
      inicio: expect.stringMatching(/-01$/),
      fim: expect.any(String),
    }),
  )
  expect(wrapper.text()).toContain('Link de pagamento pronto para enviar')
  expect(
    wrapper.get('[aria-label="Link de pagamento gerado"]').attributes('readonly'),
  ).toBeDefined()
  expect(wrapper.get('[aria-label="Selecionar parcela 1"]').attributes('disabled')).toBeDefined()
})
it('trocar o mês limpa a seleção e muda o escopo da tabela', async () => {
  const wrapper = await render()
  await wrapper.get('[aria-label="Selecionar parcela 2"]').trigger('click')
  await wrapper.get('#cobranca-month').setValue('2026-02')
  await click(wrapper, 'Aplicar período')
  expect(wrapper.findComponent(Table).props('filters')).toMatchObject({
    inicio: '2026-02-01',
    fim: '2026-02-28',
  })
  expect(wrapper.text()).toContain('Nenhuma parcela selecionada')
  expect(wrapper.findComponent(Table).attributes('state-key')).toBe(
    'cliente-dividas:28:2026-02-01:2026-02-28',
  )
})
it('repetir uma falha usa a mesma chave e preserva a seleção', async () => {
  vi.mocked(ClienteRepository.gerarLinkPeriodo).mockRejectedValueOnce({
    response: { data: { message: 'Falha temporária' } },
  })
  const wrapper = await render()
  await wrapper.get('[aria-label="Selecionar parcela 1"]').trigger('click')
  await click(wrapper, 'Gerar link de pagamento')
  expect(wrapper.get('[role="alert"]').text()).toBe('Falha temporária')
  await click(wrapper, 'Gerar link de pagamento')
  const calls = vi.mocked(ClienteRepository.gerarLinkPeriodo).mock.calls
  expect(calls[0][1].chave).toBe(calls[1][1].chave)
  expect(calls[1][1].parcelaIds).toEqual([1])
})
it('permite exportar PDF sem integração e inclui o ID da cobrança apenas quando gerada', async () => {
  const OriginalURL = URL
  vi.stubGlobal(
    'URL',
    class extends OriginalURL {
      static createObjectURL = vi.fn(() => 'blob:test')
      static revokeObjectURL = vi.fn()
    },
  )
  const create = URL.createObjectURL
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  vi.mocked(ClienteRepository.exportarDividasPdf).mockResolvedValue({
    data: new Blob(['%PDF']),
  } as any)
  const wrapper = await render(false)
  await wrapper.get('[aria-label="Selecionar parcela 2"]').trigger('click')
  expect(wrapper.text()).not.toContain('Gerar link de pagamento')
  await click(wrapper, 'Exportar PDF')
  expect(ClienteRepository.exportarDividasPdf).toHaveBeenCalledWith(
    28,
    expect.objectContaining({ parcelaIds: [2], cobrancaId: undefined }),
  )
  expect(create).toHaveBeenCalled()
  const charged = await render()
  await charged.get('[aria-label="Selecionar parcela 1"]').trigger('click')
  await click(charged, 'Gerar link de pagamento')
  await click(charged, 'Exportar PDF')
  expect(ClienteRepository.exportarDividasPdf).toHaveBeenLastCalledWith(
    28,
    expect.objectContaining({
      parcelaIds: [1],
      cobrancaId: undefined,
      selecaoChave: '28:checkout-demo',
    }),
  )
})
it('PIX manual usa a chave das configurações e dispensa o checkout no PDF', async () => {
  const OriginalURL = URL
  vi.stubGlobal(
    'URL',
    class extends OriginalURL {
      static createObjectURL = vi.fn(() => 'blob:test')
      static revokeObjectURL = vi.fn()
    },
  )
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  vi.mocked(ClienteRepository.exportarDividasPdf).mockResolvedValue({
    data: new Blob(['%PDF']),
  } as any)
  const wrapper = await render(false)
  await wrapper.get('[aria-label="Selecionar parcela 1"]').trigger('click')
  await wrapper.get('[aria-label="Incluir PIX manual no PDF"]').trigger('click')
  expect((wrapper.get('[aria-label="Chave PIX salva"]').element as HTMLInputElement).value).toBe(
    'financeiro@example.com',
  )
  await click(wrapper, 'Exportar PDF')
  expect(ClienteRepository.exportarDividasPdf).toHaveBeenCalledWith(
    28,
    expect.objectContaining({
      parcelaIds: [1],
      incluirPixManual: true,
      chavePixEsperada: 'financeiro@example.com',
      selecaoChave: undefined,
    }),
  )
  expect(ClienteRepository.gerarLinkPeriodo).not.toHaveBeenCalled()
})
it('mantém a geração bloqueada sem conexão de pagamento', async () => {
  access.ready = false
  const wrapper = await render()
  await wrapper.get('[aria-label="Selecionar parcela 1"]').trigger('click')
  expect(
    wrapper
      .findAll('button')
      .find((b) => b.text() === 'Gerar link de pagamento')!
      .attributes('disabled'),
  ).toBeDefined()
  expect(ClienteRepository.gerarLinkPeriodo).not.toHaveBeenCalled()
})
it('aplica período personalizado e valida datas limpas sem perder o filtro aplicado', async () => {
  const wrapper = await render()
  wrapper.findComponent(Select).vm.$emit('update:modelValue', 'periodo')
  await flushPromises()
  const calendars = wrapper.findAllComponents(Calendarpicker)
  calendars[0].vm.$emit('update:modelValue', new Date(2026, 10, 1))
  calendars[1].vm.$emit('update:modelValue', new Date(2026, 11, 31))
  await flushPromises()
  await click(wrapper, 'Aplicar período')
  expect(wrapper.findComponent(Table).props('filters')).toMatchObject({
    inicio: '2026-11-01',
    fim: '2026-12-31',
  })
  calendars[0].vm.$emit('update:modelValue', null)
  await flushPromises()
  await click(wrapper, 'Aplicar período')
  expect(wrapper.get('[role="alert"]').text()).toContain('Informe as duas datas')
  expect(wrapper.findComponent(Table).props('filters')).toMatchObject({
    inicio: '2026-11-01',
    fim: '2026-12-31',
  })
})

it('mantém um único resumo com total, contagem e opção de limpar', async () => {
  const wrapper = await render()
  const resumo = () => wrapper.get('[aria-live="polite"]').text().replace(/\s+/g, ' ')
  expect(resumo()).toContain('Nenhuma parcela selecionada')
  expect(wrapper.findAll('[aria-live="polite"]')).toHaveLength(1)
  await wrapper.get('[aria-label="Selecionar parcela 1"]').trigger('click')
  expect(resumo()).toContain('1 parcela selecionada')
  await wrapper.get('[aria-label="Selecionar parcela 2"]').trigger('click')
  expect(resumo()).toContain('2 parcelas selecionadas')
  expect(resumo()).toContain('R$ 150,00')
  await click(wrapper, 'Limpar seleção')
  expect(resumo()).toContain('R$ 0,00')
  expect(wrapper.text()).not.toContain('Limpar seleção')
})
