import { defineComponent, h, nextTick, reactive, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { provideFilterFeedback, useMobileFilterFeedback } from './useFilterFeedback'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'

describe('Controles de filtros compartilhados', () => {
  it('mostra o contador e a ação destacada apenas quando há critérios ativos', async () => {
    const wrapper = mount(ActiveFilterStatus, { props: { count: 0 } })
    expect(wrapper.find('button').exists()).toBe(false)
    await wrapper.setProps({ count: 1, showOpen: true })
    expect(wrapper.get('button [role="status"]').text()).toBe('1')
    expect(wrapper.get('[role="status"]').classes()).toContain('absolute')
    expect(wrapper.get('[role="status"]').attributes('aria-label')).toBe('1 filtro ativo')
    const clear = wrapper.get('button.filter-clear-button')
    expect(clear.classes()).toContain('bg-amber-100')
    await clear.trigger('click')
    expect(wrapper.emitted('clear')).toHaveLength(1)
    await wrapper.setProps({ count: 3 })
    expect(wrapper.get('[role="status"]').text()).toBe('3')
  })

  it('sincroniza a busca móvel e limpa busca e critérios através da barra de ações', async () => {
    const filters = reactive({ status: 'PENDENTE', update: 0 })
    const search = ref('Cliente')
    const clear = vi.fn(() => {
      filters.status = 'TODOS'
      filters.update++
    })
    const Child = defineComponent({
      setup() {
        useMobileFilterFeedback(search)
        return () => h(MobileBottomBar)
      },
    })
    const wrapper = mount(
      defineComponent({
        setup() {
          const feedback = provideFilterFeedback({ filters: () => filters, clear, open: vi.fn() })
          // A tabela desktop pode continuar montada e oculta por CSS no celular.
          feedback.tableControls.value = 1
          return () => h(Child)
        },
      }),
    )
    expect(wrapper.get('button [role="status"]').text()).toBe('2')
    await wrapper.get('button.filter-clear-button').trigger('click')
    expect(search.value).toBe('')
    expect(filters.status).toBe('TODOS')
    expect(clear).toHaveBeenCalledOnce()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('nos painéis mantém a contagem aplicada enquanto o modal edita os rascunhos', async () => {
    const filters = reactive({ status: 'TODOS' }),
      loading = ref(false)
    let feedback!: ReturnType<typeof provideFilterFeedback>
    const wrapper = mount(
      defineComponent({
        setup() {
          feedback = provideFilterFeedback({
            filters: () => filters,
            appliedOn: loading,
            clear: () => {
              filters.status = 'TODOS'
            },
          })
          return () =>
            h(ActiveFilterStatus, { count: feedback.count.value, onClear: feedback.clear })
        },
      }),
    )
    filters.status = 'PAGO'
    await nextTick()
    expect(feedback.count.value).toBe(0)
    loading.value = true
    await nextTick()
    expect(feedback.count.value).toBe(1)
    loading.value = false
    filters.status = 'TODOS'
    await nextTick()
    expect(feedback.count.value).toBe(1)
    feedback.clear()
    await nextTick()
    expect(feedback.count.value).toBe(0)
    wrapper.unmount()
  })
})
