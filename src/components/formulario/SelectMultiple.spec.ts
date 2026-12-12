import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import SelectMultiple from './SelectMultiple.vue'
describe('Busca no seletor múltiplo', () => {
  it.each(['feijao', 'FEIJÃO'])('encontra rótulos e subtítulos com %s', async (search) => {
    const wrapper = mount(SelectMultiple, {
      props: {
        modelValue: [],
        options: [
          { value: 7, label: 'Feijão' },
          { value: 8, label: 'Alimento', subtitle: 'Feijao preto' },
          { value: 9, label: 'Arroz' },
        ],
      },
    })
    try {
      await wrapper.get('button').trigger('click')
      await wrapper.get('input[type="search"]').setValue(search)
      expect(wrapper.text()).toContain('Feijão')
      expect(wrapper.text()).toContain('Feijao preto')
      expect(wrapper.text()).not.toContain('Arroz')
    } finally {
      wrapper.unmount()
    }
  })
})
