import { useUiStore } from '@/stores/ui/uiStore'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import BulkActions from './BulkActionsLancamentos.vue'

const mocks = vi.hoisted(() => ({
  confirm: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}))
vi.mock('@/composables/useConfirm', () => ({ useConfirm: () => ({ confirm: mocks.confirm }) }))
vi.mock('vue-toastification', () => ({ useToast: () => mocks }))
vi.mock('@/repositories/lancamento-repository', () => ({
  LancamentosRepository: { atualizarEmMassa: vi.fn(), remove: vi.fn() },
}))
vi.mock('@/components/formulario/Select2Ajax.vue', () => ({
  default: {
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: `<select :disabled="disabled" :value="modelValue" @change="$emit('update:modelValue', Number($event.target.value))"><option value="">Selecione</option><option value="21">Nova conta</option></select>`,
  },
}))
vi.mock('@/components/ui/dialog', () => ({
  Dialog: { props: ['open'], template: '<section v-if="open"><slot /></section>' },
  DialogContent: { template: '<div><slot /></div>' },
  DialogHeader: { template: '<header><slot /></header>' },
  DialogFooter: { template: '<footer><slot /></footer>' },
  DialogTitle: { template: '<h2><slot /></h2>' },
  DialogDescription: { template: '<p><slot /></p>' },
}))

enableAutoUnmount(afterEach)
beforeEach(() => {
  setActivePinia(createPinia())
  useUiStore().usuarioLogged = { permissao: 'root' } as any
  vi.clearAllMocks()
  mocks.confirm.mockResolvedValue(true)
  vi.mocked(LancamentosRepository.atualizarEmMassa).mockResolvedValue({
    message: 'ok',
    data: { atualizados: 2 },
  })
})
function setup(ids = [12, 13]) {
  const store = useLancamentosStore()
  store.selectedIds = ids
  const update = vi.spyOn(store, 'updateTable')
  const reset = vi.fn()
  const wrapper = mount(BulkActions, { props: { table: { resetRowSelection: reset } as any } })
  const button = (label: string) => wrapper.findAll('button').find((node) => node.text() === label)!
  const open = async () => {
    await button('Conta padrão').trigger('click')
  }
  const select = async () => {
    await wrapper.get('#conta-lancamentos-massa').setValue('21')
  }
  return { wrapper, store, reset, update, button, open, select }
}

it('cancelar a exclusão em lote mantém seleção e não envia remoções', async () => {
  mocks.confirm.mockResolvedValueOnce(false)
  const { store, button, reset, update } = setup()
  await button('Excluir').trigger('click')
  await flushPromises()
  expect(mocks.confirm).toHaveBeenCalledWith(expect.objectContaining({
    variant: 'alert-dialog', message: expect.stringContaining('2 lançamento(s)'),
  }))
  expect(LancamentosRepository.remove).not.toHaveBeenCalled()
  expect(store.selectedIds).toEqual([12, 13])
  expect(reset).not.toHaveBeenCalled()
  expect(update).not.toHaveBeenCalled()
  expect(button('Excluir').attributes('disabled')).toBeUndefined()
})

it('a exclusão em lote aguarda confirmação, bloqueia duplicação e envia os IDs revisados', async () => {
  let decidir!: (value: boolean) => void
  mocks.confirm.mockImplementationOnce(() => new Promise<boolean>((resolve) => { decidir = resolve }))
  const { store, button, reset } = setup()
  await button('Excluir').trigger('click')
  expect(LancamentosRepository.remove).not.toHaveBeenCalled()
  expect(button('Excluir').attributes('disabled')).toBeDefined()
  await button('Excluir').trigger('click')
  expect(mocks.confirm).toHaveBeenCalledTimes(1)
  store.selectedIds = [99]
  decidir(true)
  await flushPromises()
  expect(vi.mocked(LancamentosRepository.remove).mock.calls.map(([id]) => id)).toEqual([12, 13])
  expect(reset).toHaveBeenCalledOnce()
})

it('oferece conta padrão para seleção e exige uma conta antes de aplicar', async () => {
  const { wrapper, button, open } = setup()
  await open()
  expect(wrapper.text()).toContain('Alterar conta padrão em massa')
  expect(wrapper.text()).toContain(
    'As contas já salvas nas parcelas e nas quitações serão preservadas',
  )
  expect(button('Aplicar conta padrão').attributes('disabled')).toBeDefined()
  expect(LancamentosRepository.atualizarEmMassa).not.toHaveBeenCalled()
})

it('atualiza apenas o padrão dos lançamentos e recarrega a tabela após confirmação', async () => {
  const { store, button, open, select, reset, update } = setup()
  await open()
  await select()
  await button('Aplicar conta padrão').trigger('click')
  await flushPromises()
  expect(LancamentosRepository.atualizarEmMassa).toHaveBeenCalledWith([12, 13], {
    contasFinanceiroId: 21,
  })
  expect(store.selectedIds).toEqual([])
  expect(reset).toHaveBeenCalledOnce()
  expect(update).toHaveBeenCalledOnce()
  expect(mocks.success).toHaveBeenCalledWith('Conta padrão atualizada em 2 lançamento(s).')
})

it('cancelar a confirmação mantém a seleção sem gravar', async () => {
  mocks.confirm.mockResolvedValue(false)
  const { store, button, open, select } = setup()
  await open()
  await select()
  await button('Aplicar conta padrão').trigger('click')
  await flushPromises()
  expect(LancamentosRepository.atualizarEmMassa).not.toHaveBeenCalled()
  expect(store.selectedIds).toEqual([12, 13])
  expect(button('Aplicar conta padrão').attributes('disabled')).toBeUndefined()
})

it('congela os IDs ao abrir, mesmo que a seleção da listagem seja renovada', async () => {
  const { store, button, open, select } = setup()
  await open()
  await select()
  store.selectedIds = [99]
  await button('Aplicar conta padrão').trigger('click')
  await flushPromises()
  expect(LancamentosRepository.atualizarEmMassa).toHaveBeenCalledWith([12, 13], {
    contasFinanceiroId: 21,
  })
})

it('evita submissão duplicada e bloqueia ações durante o envio', async () => {
  let finish!: (value: any) => void
  vi.mocked(LancamentosRepository.atualizarEmMassa).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  const { wrapper, button, open, select } = setup()
  await open()
  await select()
  await button('Aplicar conta padrão').trigger('click')
  await flushPromises()
  expect(button('Aplicar conta padrão').attributes('disabled')).toBeDefined()
  expect(wrapper.get('#conta-lancamentos-massa').attributes('disabled')).toBeDefined()
  await button('Aplicar conta padrão').trigger('click')
  expect(LancamentosRepository.atualizarEmMassa).toHaveBeenCalledOnce()
  finish({ data: { atualizados: 2 } })
  await flushPromises()
})

it('preserva seleção e exibe o motivo do backend quando o lote é recusado', async () => {
  vi.mocked(LancamentosRepository.atualizarEmMassa).mockRejectedValueOnce({
    response: { data: { message: 'Movimentação protegida' } },
  })
  const { store, button, open, select, update } = setup()
  await open()
  await select()
  await button('Aplicar conta padrão').trigger('click')
  await flushPromises()
  expect(mocks.error).toHaveBeenCalledWith('Movimentação protegida')
  expect(store.selectedIds).toEqual([12, 13])
  expect(update).not.toHaveBeenCalled()
  expect(button('Aplicar conta padrão').attributes('disabled')).toBeUndefined()
})

it('não oferece ações de lote sem lançamentos selecionados', () => {
  const { wrapper } = setup([])
  expect(wrapper.findAll('button')).toHaveLength(0)
})
