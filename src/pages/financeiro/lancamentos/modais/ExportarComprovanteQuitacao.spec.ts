import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, shallowMount } from '@vue/test-utils'
import { AxiosError } from 'axios'
import ExportarComprovanteQuitacao from './ExportarComprovanteQuitacao.vue'
import ModalView from '@/components/formulario/ModalView.vue'
import { RadioGroup } from '@/components/ui/radio-group'
import { LancamentosRepository as repo } from '@/repositories/lancamento-repository'

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('vue-toastification', () => ({ useToast: () => toast }))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: { exportarComprovanteQuitacao: vi.fn() },
}))
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn(() => 'blob:comprovante'),
    revokeObjectURL: vi.fn(),
  })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  vi.mocked(repo.exportarComprovanteQuitacao).mockResolvedValue({
    data: new Blob(['%PDF-']),
  } as any)
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const render = (parcelaId?: number) =>
  shallowMount(ExportarComprovanteQuitacao, {
    props: { open: true, lancamentoId: 12, parcelaId, descricao: 'Contrato' },
    global: {
      renderStubDefaultSlot: true,
      stubs: {
        ModalView: { props: ['open'], template: '<div v-if="open"><slot /></div>' },
        Button: { template: '<button><slot /></button>' },
        Textarea: false,
      },
    },
  })

it('exporta o lançamento em A4 com mensagem, faz download e libera a URL', async () => {
  const wrapper = render()
  expect(wrapper.text()).toContain('quitação parcial')
  await wrapper.get('textarea').setValue('  Obrigado pelo pagamento!  ')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(repo.exportarComprovanteQuitacao).toHaveBeenCalledWith(
    12,
    { formato: 'A4', mensagem: 'Obrigado pelo pagamento!' },
    undefined,
  )
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:comprovante')
  expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledOnce()
  expect(wrapper.emitted('update:open')).toContainEqual([false])
  expect(toast.success).toHaveBeenCalled()
})

it('exporta somente a parcela escolhida em 80mm', async () => {
  const wrapper = render(81)
  expect(wrapper.text()).toContain('somente a quitação desta parcela')
  wrapper.findComponent(RadioGroup).vm.$emit('update:modelValue', '80mm')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(repo.exportarComprovanteQuitacao).toHaveBeenCalledWith(
    12,
    { formato: '80mm', mensagem: undefined },
    81,
  )
})

it('impede envio duplicado e fechamento enquanto gera o PDF', async () => {
  let finish!: (value: any) => void
  vi.mocked(repo.exportarComprovanteQuitacao).mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  const wrapper = render(81)
  await wrapper.get('form').trigger('submit')
  await wrapper.get('form').trigger('submit')
  wrapper.findComponent(ModalView).vm.$emit('update:open', false)
  await flushPromises()
  expect(repo.exportarComprovanteQuitacao).toHaveBeenCalledOnce()
  expect(wrapper.emitted('update:open')).toBeUndefined()
  expect(wrapper.get('fieldset').attributes('disabled')).toBeDefined()
  finish({ data: new Blob(['%PDF-']) })
  await flushPromises()
})

it('exibe a recusa do backend recebida como blob e permite nova tentativa', async () => {
  const body = new Blob(['{}'])
  Object.defineProperty(body, 'text', {
    value: async () => JSON.stringify({ message: 'Esta parcela foi estornada.' }),
  })
  vi.mocked(repo.exportarComprovanteQuitacao).mockRejectedValueOnce(
    new AxiosError('409', undefined, undefined, undefined, { data: body } as any),
  )
  const wrapper = render(81)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(toast.error).toHaveBeenCalledWith('Esta parcela foi estornada.')
  expect(wrapper.emitted('update:open')).toBeUndefined()
  expect(wrapper.get('fieldset').attributes('disabled')).toBeUndefined()
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(toast.success).toHaveBeenCalledOnce()
})
