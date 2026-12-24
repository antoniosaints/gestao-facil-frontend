import { shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import FiltrosTabela from './FiltrosTabela.vue'

describe('Categoria na barra dos lançamentos', () => {
  it('usa o seletor AJAX, restaura o ID selecionado e permite limpar sem enviar o sentinela all', async () => {
    const wrapper = shallowMount(FiltrosTabela, {
      props: { periodo: 'TODOS', categoriaId: 8, status: 'TODOS', hasActiveFilters: true },
    })
    const select = wrapper.getComponent(Select2Ajax)
    expect(select.props()).toMatchObject({ modelValue: 8, url: '/lancamentos/categorias/select2', allowClear: true })
    select.vm.$emit('update:modelValue', 42)
    select.vm.$emit('update:modelValue', null)
    expect(wrapper.emitted('categoria')).toEqual([[42], [null]])
    await wrapper.setProps({ categoriaId: null })
    expect(select.props('modelValue')).toBeNull()
    wrapper.unmount()
  })
})
