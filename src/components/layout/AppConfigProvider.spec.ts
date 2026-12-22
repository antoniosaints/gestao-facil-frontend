import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import AppConfigProvider from './AppConfigProvider.vue'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

const clientWidthDescriptor = Object.getOwnPropertyDescriptor(
  document.documentElement,
  'clientWidth',
)
const wrappers: ReturnType<typeof mount>[] = []
let desktop = true
let supported = true

beforeEach(() => {
  desktop = true
  supported = true
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: desktop, addEventListener() {}, removeEventListener() {} })),
  )
  vi.stubGlobal('CSS', { supports: () => supported })
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  Object.defineProperty(document.documentElement, 'clientWidth', {
    configurable: true,
    get: () => window.innerWidth - 6,
  })
})

afterEach(async () => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  await flushPromises()
  vi.unstubAllGlobals()
  if (clientWidthDescriptor)
    Object.defineProperty(document.documentElement, 'clientWidth', clientWidthDescriptor)
  else Reflect.deleteProperty(document.documentElement, 'clientWidth')
  document.body.removeAttribute('style')
})

async function render() {
  const wrapper = mount(
    defineComponent({
      components: { AppConfigProvider, Dialog, DialogContent, DialogTitle, DialogDescription },
      setup: () => ({ open: ref(false), nested: ref(false) }),
      template: `<AppConfigProvider>
      <Dialog v-model:open="open"><DialogContent><DialogTitle>Primeiro modal</DialogTitle><DialogDescription>Teste de rolagem</DialogDescription></DialogContent></Dialog>
      <Dialog v-model:open="nested"><DialogContent><DialogTitle>Segundo modal</DialogTitle><DialogDescription>Outro modal</DialogDescription></DialogContent></Dialog>
    </AppConfigProvider>`,
    }),
    { attachTo: document.body },
  )
  wrappers.push(wrapper)
  await flushPromises()
  wrapper.vm.open = true
  await flushPromises()
  return wrapper
}

describe('Reserva de espaço da barra de rolagem', () => {
  it('bloqueia o fundo sem acrescentar uma segunda compensação no desktop', async () => {
    const wrapper = await render()
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.paddingRight).toBe('0px')
    wrapper.vm.nested = true
    await flushPromises()
    wrapper.vm.open = false
    await flushPromises()
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.paddingRight).toBe('0px')
    wrapper.vm.nested = false
    await flushPromises()
    expect(document.body.style.overflow).toBe('')
    expect(document.body.style.paddingRight).toBe('')
  })

  it.each(['mobile', 'navegador sem suporte', 'CSS.supports indisponível'])(
    'preserva a compensação nativa em %s',
    async (mode) => {
      desktop = mode !== 'mobile'
      supported = mode !== 'navegador sem suporte'
      if (mode === 'CSS.supports indisponível') vi.stubGlobal('CSS', {})
      await render()
      expect(document.body.style.overflow).toBe('hidden')
      expect(document.body.style.paddingRight).toBe('6px')
    },
  )
})
