import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'
import TemaPage from './TemaPage.vue'
import { Switch } from '@/components/ui/switch'
import { ContaRepository } from '@/repositories/conta-repository'
import { setThemeCustomization } from '@/utils/theme'
import { DEFAULT_THEME_CUSTOMIZATION } from '@/utils/themeCustomization'
vi.mock('@/stores/ui/uiStore', () => ({
  useUiStore: () => ({ estiloCarregamento: 'ATUAL', estiloUi: 'PADRAO' }),
}))
vi.mock('@/repositories/conta-repository', () => ({
  ContaRepository: { getParametros: vi.fn(), parametros: vi.fn() },
}))
vi.mock('@/utils/theme', () => ({ setThemeCustomization: vi.fn() }))
vi.mock('vue-toastification', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(ContaRepository.getParametros).mockResolvedValue({
    data: { temaPersonalizado: { ...DEFAULT_THEME_CUSTOMIZATION } },
  } as any)
  vi.mocked(ContaRepository.parametros).mockResolvedValue({} as any)
})
async function render() {
  const wrapper = shallowMount(TemaPage, { global: { renderStubDefaultSlot: true } })
  await flushPromises()
  const toggle = wrapper
    .findAllComponents(Switch)
    .find((s) => s.attributes('id') === 'modo-baixa-cor')!
  return { wrapper, toggle }
}
describe('Aparência em baixa cor', () => {
  it('aplica a prévia imediatamente, mantém a opção ao trocar paleta e salva na conta', async () => {
    const { wrapper, toggle } = await render()
    toggle.vm.$emit('update:modelValue', true)
    await nextTick()
    expect(setThemeCustomization).toHaveBeenLastCalledWith(
      expect.objectContaining({ baixaCor: true }),
    )
    await wrapper
      .findAll('button')
      .find((b) => b.text().includes('Esmeralda'))!
      .trigger('click')
    expect(setThemeCustomization).toHaveBeenLastCalledWith(
      expect.objectContaining({ baixaCor: true, primariaLight: '#059669' }),
    )
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(ContaRepository.parametros).toHaveBeenLastCalledWith(
      expect.objectContaining({ temaPersonalizado: expect.objectContaining({ baixaCor: true }) }),
    )
  })
  it('recupera a escolha salva e permite desativar sem perder as cores personalizadas', async () => {
    vi.mocked(ContaRepository.getParametros).mockResolvedValue({
      data: {
        temaPersonalizado: {
          ...DEFAULT_THEME_CUSTOMIZATION,
          baixaCor: true,
          primariaLight: '#7C3AED',
        },
      },
    } as any)
    const { wrapper, toggle } = await render()
    expect(toggle.props('modelValue')).toBe(true)
    toggle.vm.$emit('update:modelValue', false)
    await nextTick()
    expect(setThemeCustomization).toHaveBeenLastCalledWith(
      expect.objectContaining({ baixaCor: false, primariaLight: '#7C3AED' }),
    )
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(ContaRepository.parametros).toHaveBeenLastCalledWith(
      expect.objectContaining({
        temaPersonalizado: expect.objectContaining({ baixaCor: false, primariaLight: '#7C3AED' }),
      }),
    )
  })
})
