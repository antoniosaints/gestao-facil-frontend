import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, ref } from 'vue'
import { createPinia } from 'pinia'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import Select2Ajax from './Select2Ajax.vue'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
enableAutoUnmount(afterEach)

describe('Validação nativa dos seletores nos formulários', () => {
  it('reconhece o valor inicial de um seletor estático obrigatório sem precisar abrir a lista', async () => {
    const wrapper = mount(
      defineComponent({
        components: { Select, SelectContent, SelectItem, SelectTrigger, SelectValue },
        setup: () => ({ value: ref('VALOR') }),
        template:
          '<form><Select v-model="value" required><SelectTrigger aria-label="Tipo de desconto"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="VALOR">Valor</SelectItem><SelectItem value="PORCENTAGEM">Porcentagem</SelectItem></SelectContent></Select></form>',
      }),
      { attachTo: document.body, global: { plugins: [createPinia()] } },
    )
    await flushPromises()
    expect(wrapper.get('select').element.value).toBe('VALOR')
    expect(wrapper.get('form').element.checkValidity()).toBe(true)
  })
  it('valida a seleção AJAX recuperada por ID, mesmo fora da primeira página', async () => {
    const loader = vi.fn(async ({ id }: { id?: string | number | null }) => ({
      results: id
        ? [{ id: 95, label: 'Vendedor escolhido' }]
        : [{ id: 1, label: 'Outro vendedor' }],
    }))
    const wrapper = mount(
      defineComponent({
        components: { Select2Ajax },
        setup: () => ({ value: ref<number | null>(95), loader }),
        template:
          '<form><Select2Ajax v-model="value" required :load-options="loader" aria-label="Vendedor" /></form>',
      }),
      { attachTo: document.body, global: { plugins: [createPinia()] } },
    )
    await flushPromises()
    expect(wrapper.text()).toContain('Vendedor escolhido')
    expect(wrapper.get('select').element.value).toBe('95')
    expect(wrapper.get('form').element.checkValidity()).toBe(true)
  })
})

function mountSelect(value: unknown, attributes = 'required', triggerAttributes = '') {
  return mount(
    defineComponent({
      components: { Select, SelectContent, SelectItem, SelectTrigger, SelectValue },
      setup: () => ({ value: ref(value), required: ref(true), disabled: ref(false) }),
      template: `<form><Select v-model="value" ${attributes}><SelectTrigger aria-label="Categoria" ${triggerAttributes}><SelectValue placeholder="Selecione..." /></SelectTrigger><SelectContent><SelectItem value="VALOR">Valor</SelectItem></SelectContent></Select><button type="submit">Salvar</button></form>`,
    }),
    { attachTo: document.body },
  )
}

describe('Campos obrigatórios compartilhados', () => {
  it('valida o modelo mesmo antes de as opções assíncronas estarem disponíveis', async () => {
    const wrapper = mount(
      defineComponent({
        components: { Select, SelectTrigger, SelectValue },
        setup: () => ({ value: ref(95) }),
        template:
          '<form><Select v-model="value" required><SelectTrigger><SelectValue>Vendedor escolhido</SelectValue></SelectTrigger></Select></form>',
      }),
      { attachTo: document.body },
    )
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(true)
    expect(wrapper.get('[role="combobox"]').attributes('aria-invalid')).toBeUndefined()
  })

  it('bloqueia o campo vazio, foca o controle visível e remove o erro após selecionar', async () => {
    const wrapper = mountSelect(undefined)
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(false)
    await flushPromises()
    const trigger = wrapper.get('[role="combobox"]')
    expect(document.activeElement).toBe(trigger.element)
    expect(trigger.attributes('aria-required')).toBe('true')
    expect(trigger.attributes('aria-invalid')).toBe('true')
    expect(document.getElementById(trigger.attributes('aria-describedby') || '')?.textContent).toContain(
      'Selecione uma opção',
    )
    wrapper.vm.value = 'VALOR'
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(true)
    expect(trigger.attributes('aria-invalid')).toBeUndefined()
  })

  it('mantém o foco no primeiro de vários seletores vazios', async () => {
    const wrapper = mount(
      defineComponent({
        components: { Select, SelectTrigger, SelectValue },
        template:
          '<form><Select required><SelectTrigger aria-label="Conta"><SelectValue /></SelectTrigger></Select><Select required><SelectTrigger aria-label="Categoria"><SelectValue /></SelectTrigger></Select></form>',
      }),
      { attachTo: document.body },
    )
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(false)
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.findAll('[role="combobox"]')[0].element)
    expect(wrapper.findAll('[aria-invalid="true"]')).toHaveLength(2)
  })

  it('respeita as condições dinâmicas de obrigatório e desabilitado usadas no financeiro', async () => {
    const wrapper = mountSelect(undefined, ':required="required" :disabled="disabled"')
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(false)
    wrapper.vm.disabled = true
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(true)
    expect(wrapper.get('[role="combobox"]').attributes('aria-invalid')).toBeUndefined()
    wrapper.vm.disabled = false
    wrapper.vm.required = false
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(true)
    wrapper.vm.required = true
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(false)
  })

  it('preserva as descrições acessíveis e erros fornecidos pelo formulário', async () => {
    const wrapper = mountSelect(
      undefined,
      'required',
      'aria-describedby="ajuda-categoria" aria-invalid="true"',
    )
    await flushPromises()
    const trigger = wrapper.get('[role="combobox"]')
    expect(trigger.attributes('aria-invalid')).toBe('true')
    expect(trigger.attributes('aria-describedby')).toBe('ajuda-categoria')
    wrapper.get('form').element.checkValidity()
    await flushPromises()
    expect(trigger.attributes('aria-describedby')).toContain('ajuda-categoria select-required-')
  })

  it('mantém um único valor no FormData e continua válido após reset do formulário', async () => {
    const wrapper = mountSelect('VALOR', 'required name="tipo"')
    await flushPromises()
    const form = wrapper.get('form').element
    expect(new FormData(form).getAll('tipo')).toEqual(['VALOR'])
    form.reset()
    await flushPromises()
    expect(form.checkValidity()).toBe(true)
    expect(wrapper.vm.value).toBe('VALOR')
  })

  it('valida seleção múltipla vazia e preenchida', async () => {
    const wrapper = mountSelect([], 'required multiple')
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(false)
    wrapper.vm.value = ['VALOR']
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(true)
  })

  it('respeita o valor inicial de um Select sem v-model', async () => {
    const wrapper = mount(
      defineComponent({
        components: { Select, SelectTrigger, SelectValue },
        template:
          '<form><Select default-value="VALOR" required><SelectTrigger><SelectValue /></SelectTrigger></Select></form>',
      }),
      { attachTo: document.body },
    )
    await flushPromises()
    expect(wrapper.get('form').element.checkValidity()).toBe(true)
  })
})
