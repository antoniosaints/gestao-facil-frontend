import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref, type Component } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { Dialog, DialogContent, DialogScrollContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Drawer, DrawerContent } from '@/components/ui/drawer'
import { AlertDialog, AlertDialogContent } from '@/components/ui/alert-dialog'
import ModalView from './ModalView.vue'
import Select2Ajax from './Select2Ajax.vue'
import Select2AjaxCreate from './Select2AjaxCreate.vue'

vi.mock('@/utils/axios', () => ({ default: { get: vi.fn(async () => ({ data: { results: [{ id: 1, label: 'Cliente de teste' }] } })) } }))
const scrollDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView')
const wrappers: ReturnType<typeof mount>[] = []
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })))
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() })
})
afterEach(() => {
  wrappers.splice(0).forEach(w => w.unmount())
  if (scrollDescriptor) Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', scrollDescriptor)
  else delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
function render(Root: Component, Content: Component, create = false, contentStyle?: unknown) {
  const Host = defineComponent({
    components: { Root, Content, DialogTitle, DialogDescription, Select2Ajax, Select2AjaxCreate },
    setup: () => ({ open: ref(true), selected: ref<number | null>(null), create, contentStyle }),
    template: `<Root v-model:open="open" :should-scale-background="false"><Content v-bind="contentStyle ? { contentStyle } : {}">
      <DialogTitle>Nova conversa</DialogTitle><DialogDescription>Escolha um cliente</DialogDescription>
      <Select2AjaxCreate v-if="create" v-model="selected" url="/clientes/select2" create-url="/clientes" />
      <Select2Ajax v-else v-model="selected" url="/clientes/select2" />
      <button>Cancelar</button></Content></Root>`,
  })
  const w = mount(Host, { attachTo: document.body })
  wrappers.push(w)
  return w
}
async function abrir(w: ReturnType<typeof mount>, create = false) {
  await flushPromises()
  const select = w.findComponent(create ? Select2AjaxCreate : Select2Ajax)
  ;(select.vm as unknown as { open: () => void }).open()
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 90))
  return document.querySelector<HTMLElement>('[role="listbox"]')!
}
describe('Camadas dos SelectAjax dentro de modais reais', () => {
  it.each([
    ['Dialog', Dialog, DialogContent], ['Dialog com rolagem', Dialog, DialogScrollContent],
    ['Sheet', Sheet, SheetContent], ['Drawer', Drawer, DrawerContent],
    ['AlertDialog', AlertDialog, AlertDialogContent],
  ] as const)('%s mantém busca e opções acima da superfície, seleciona por teclado e preserva o modal', async (_name, Root, Content) => {
    const w = render(Root, Content)
    const list = await abrir(w)
    const modal = document.querySelector<HTMLElement>('[role="dialog"], [role="alertdialog"]')!
    expect(list).not.toBeNull()
    expect(Number(list.style.zIndex)).toBeGreaterThan(Number(modal.style.zIndex))
    expect(modal.contains(list)).toBe(false)
    const search = document.querySelector<HTMLInputElement>('input[aria-label="Buscar opções"]')!
    expect(document.activeElement).toBe(search)
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(w.vm.selected).toBe(1)
    expect(w.vm.open).toBe(true)
    expect(document.querySelector('[role="listbox"]')).toBeNull()
  })
  it('SelectAjax com criação também herda a camada personalizada do modal', async () => {
    const w = render(Dialog, DialogContent, true, [{ color: 'red' }, 'z-index: 800'])
    const list = await abrir(w, true)
    const modal = document.querySelector<HTMLElement>('[role="dialog"]')!
    expect(Number(modal.style.zIndex)).toBe(800)
    expect(Number(list.style.zIndex)).toBeGreaterThan(800)
  })
  it('camada de modal aninhado e seu seletor fica acima do seletor do modal pai', async () => {
    const Host = defineComponent({
      components: { Dialog, DialogContent, DialogTitle, DialogDescription, Select2Ajax },
      template: `<Dialog :open="true"><DialogContent><DialogTitle>Pai</DialogTitle><DialogDescription>Teste</DialogDescription>
        <Dialog :open="true"><DialogContent><DialogTitle>Filho</DialogTitle><DialogDescription>Teste</DialogDescription>
          <Select2Ajax url="/clientes/select2" /></DialogContent></Dialog>
      </DialogContent></Dialog>`,
    })
    const w = mount(Host, { attachTo: document.body }); wrappers.push(w)
    const list = await abrir(w)
    const modals = [...document.querySelectorAll<HTMLElement>('[role="dialog"]')]
    expect(modals).toHaveLength(2)
    const layers = modals.map(m => Number(m.style.zIndex)).sort((a, b) => a - b)
    expect(layers[1]).toBeGreaterThan(layers[0] + 5)
    expect(Number(list.style.zIndex)).toBeGreaterThan(layers[1])
  })
  it('ModalView conserva sua camada explícita e o dropdown fica à frente', async () => {
    const Host = defineComponent({ components: { ModalView, Select2Ajax }, template: '<ModalView :open="true" title="Editar" description="Escolha um cliente"><Select2Ajax url="/clientes/select2" /></ModalView>' })
    const w = mount(Host, { attachTo: document.body }); wrappers.push(w)
    const list = await abrir(w)
    const modal = document.querySelector<HTMLElement>('[role="dialog"]')!
    expect(Number(list.style.zIndex)).toBeGreaterThan(Number(modal.style.zIndex))
  })
})
