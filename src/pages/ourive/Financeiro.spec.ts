import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import Financeiro from './Financeiro.vue'
import { useMonetaryVisibility } from '@/utils/monetaryVisibility'

const mocks = vi.hoisted(() => ({
  capabilities: new Set(['PAGAMENTOS', 'PROLABORE']), transfers: vi.fn(), proLabore: vi.fn(), pay: vi.fn(), create: vi.fn(), payProLabore: vi.fn(), info: vi.fn(), error: vi.fn(), success: vi.fn(),
}))
vi.mock('@/stores/ui/uiStore', () => ({ useUiStore: () => ({ hasOuriveCapability: (capability: string) => mocks.capabilities.has(capability) }) }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ info: mocks.info, error: mocks.error, success: mocks.success }) }))
vi.mock('@/repositories/ourive-repository', () => ({ OuriveRepository: { repasses: mocks.transfers, proLabore: mocks.proLabore, consolidarPagamento: mocks.pay, criarProLabore: mocks.create, pagarProLabore: mocks.payProLabore } }))
const rows = [
  { id: 1, usuarioId: 7, usuario: { nome: 'Ana' }, valor: 150, status: 'PENDENTE', ordem: { codigoRastreio: 'OUR-001', cliente: { nome: 'Marina' } } },
  { id: 2, usuarioId: 7, usuario: { nome: 'Ana' }, valor: 75, status: 'PENDENTE', ordem: { codigoRastreio: 'OUR-002', cliente: { nome: 'Marina' } } },
  { id: 3, usuarioId: 8, usuario: { nome: 'Bruno' }, valor: 1000, status: 'PENDENTE', ordem: { codigoRastreio: 'OUR-003' } },
]
const TableStub = defineComponent({
  props: ['columns', 'api'],
  setup(props, { slots }) {
    return () => h('div', [slots.toolbar?.(), h('table', [h('tbody', (String(props.api).endsWith('/repasses') ? rows : []).map(row => h('tr', (props.columns as any[]).map(column => h('td', [typeof column.cell === 'function' ? column.cell({ row: { original: row } }) : ''])))))])])
  },
})
const modal = { props: ['open'], template: '<section v-if="open"><slot/><slot name="footer"/></section>' }
const select = { props: ['modelValue'], emits: ['update:modelValue'], template: '<input data-testid="beneficiario" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />' }
const calendar = { props: ['modelValue'], emits: ['update:modelValue'], template: '<input data-testid="competencia" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />' }
async function render() {
  const wrapper = mount(Financeiro, { attachTo: document.body, global: { stubs: { DataTable: TableStub, ModalView: modal, Select2Ajax: select, Calendarpicker: calendar } } })
  await flushPromises()
  return wrapper
}
async function click(wrapper: ReturnType<typeof mount>, text: string) {
  const button = wrapper.findAll('button').find(button => button.text() === text)!
  expect(button).toBeDefined()
  await button.trigger('click')
  await flushPromises()
}
beforeEach(() => {
  vi.clearAllMocks()
  mocks.capabilities = new Set(['PAGAMENTOS', 'PROLABORE'])
  mocks.transfers.mockResolvedValue(rows)
  mocks.proLabore.mockResolvedValue([{ id: 10, valor: 200, status: 'PENDENTE' }])
  mocks.pay.mockResolvedValue({})
  mocks.create.mockResolvedValue({})
  mocks.payProLabore.mockResolvedValue({})
  useMonetaryVisibility().setHidden(false)
})
afterEach(() => { useMonetaryVisibility().setHidden(false) })
enableAutoUnmount(afterEach)

it('seleciona repasses de um único ourives e mostra o total antes de consolidar', async () => {
  const w = await render()
  await w.get('[aria-label="Selecionar repasse 1"]').trigger('click')
  expect(w.get('[aria-label="Repasses selecionados"]').text()).toContain('150,00')
  expect(w.get('[aria-label="Selecionar repasse 3"]').attributes('disabled')).toBeDefined()
  await w.get('[aria-label="Selecionar repasse 2"]').trigger('click')
  expect(w.get('[aria-label="Repasses selecionados"]').text()).toContain('225,00')
  await click(w, 'Consolidar pagamento')
  expect(mocks.pay).toHaveBeenCalledWith(expect.objectContaining({ repasseIds: [1, 2] }))
  expect(w.find('[aria-label="Repasses selecionados"]').exists()).toBe(false)
})

it('limpa a seleção e libera a escolha de outro profissional', async () => {
  const w = await render()
  await w.get('[aria-label="Selecionar repasse 1"]').trigger('click')
  await click(w, 'Limpar seleção')
  expect(w.get('[aria-label="Selecionar repasse 3"]').attributes('disabled')).toBeUndefined()
  await w.get('[aria-label="Selecionar repasse 3"]').trigger('click')
  expect(w.get('[aria-label="Repasses selecionados"]').text()).toContain('Bruno')
  expect(mocks.pay).not.toHaveBeenCalled()
})

it('oculta valores nos indicadores, nas células e no resumo da seleção', async () => {
  const w = await render()
  await w.get('[aria-label="Selecionar repasse 1"]').trigger('click')
  await w.get('[aria-label="Ocultar valores monetários"]').trigger('click')
  expect(w.text()).not.toContain('150,00')
  expect(w.text()).not.toContain('1.225,00')
  expect(w.get('[aria-label="Repasses selecionados"]').text()).toContain('R$ ••••')
  await w.get('[aria-label="Mostrar valores monetários"]').trigger('click')
  expect(w.get('[aria-label="Repasses selecionados"]').text()).toContain('150,00')
})

it('consulta somente as áreas financeiras permitidas pelo perfil', async () => {
  mocks.capabilities = new Set(['PAGAMENTOS'])
  const w = await render()
  expect(mocks.proLabore).not.toHaveBeenCalled()
  expect(w.findAll('[role="tab"]').some(tab => tab.text() === 'Pró-labore')).toBe(false)
  await (w.vm as any).createProLabore()
  expect(mocks.create).not.toHaveBeenCalled()
})

it('mantém o formulário e evita duplicar o pró-labore durante o salvamento', async () => {
  let finish!: (value: unknown) => void
  mocks.create.mockImplementationOnce(() => new Promise(resolve => { finish = resolve }))
  const w = await render()
  const tab = w.findAll('[role="tab"]').find(tab => tab.text() === 'Pró-labore')!
  await tab.trigger('mousedown', { button: 0 })
  await flushPromises()
  await click(w, 'Novo pró-labore')
  await w.get('[data-testid="beneficiario"]').setValue('12')
  await w.get('[data-testid="competencia"]').setValue('2026-12')
  await w.get('input[placeholder="0,00"]').setValue('150,00')
  await w.get('form').trigger('submit')
  await w.get('form').trigger('submit')
  expect(mocks.create).toHaveBeenCalledTimes(1)
  expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ beneficiarioId: 12, valor: 150, competencia: '2026-12-01T12:00:00' }))
  expect(w.get('button[form="ourive-prolabore-form"]').attributes('disabled')).toBeDefined()
  finish({})
  await flushPromises()
  expect(w.find('form').exists()).toBe(false)
})

it('mostra falha do resumo e oferece nova tentativa sem apresentar totais zerados como resultado', async () => {
  mocks.transfers.mockRejectedValueOnce(new Error('Indisponível'))
  const w = await render()
  expect(w.get('[role="alert"]').text()).toContain('Não foi possível carregar')
  await click(w, 'Tentar novamente')
  expect(w.find('[role="alert"]').exists()).toBe(false)
})
