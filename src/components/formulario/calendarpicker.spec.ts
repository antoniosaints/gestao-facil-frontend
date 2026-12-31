import { afterEach, describe, expect, it } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import Calendarpicker from './calendarpicker.vue'
const wrappers: ReturnType<typeof mount>[] = []
const hosts: HTMLElement[] = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  hosts.splice(0).forEach((host) => host.remove())
})
function render(props: any = {}, target: HTMLElement = document.body) {
  const w = mount(Calendarpicker, {
    props,
    attachTo: target,
    global: { stubs: { transition: false } },
  })
  wrappers.push(w)
  return w
}
describe('Datepicker padrão em português', () => {
  it('exibe o dia em português, nome e ID do campo, sem deslocar uma data civil', async () => {
    const w = render({
      modelValue: '2026-08-11',
      modelType: 'yyyy-MM-dd',
      id: 'vencimento',
      name: 'vencimento',
      required: true,
    })
    await flushPromises()
    expect((w.get('#dp-input-vencimento').element as HTMLInputElement).value).toBe('11/08/2026')
    expect(w.get('input').attributes('name')).toBe('vencimento')
    expect(w.get('input').attributes('required')).toBeDefined()
    expect(w.getComponent({ name: 'VueDatePicker' }).props('locale')).toBe('pt-BR')
  })
  it('mantém Date e Date[] nos formulários legados', async () => {
    const date = new Date(2026, 7, 11)
    const w = render({ modelValue: '2026-08-11' })
    await flushPromises()
    expect((w.get('input').element as HTMLInputElement).value).toBe('11/08/2026')
    w.getComponent({ name: 'VueDatePicker' }).vm.$emit('update:model-value', date)
    await flushPromises()
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([date])
    const range = [new Date(2026, 7, 1), new Date(2026, 7, 31)]
    await w.setProps({ range: true, modelValue: range })
    expect(w.getComponent({ name: 'VueDatePicker' }).props('modelValue')).toEqual(range)
  })
  it('formata competência mensal e conserva YYYY-MM no modelo', async () => {
    const w = render({
      mode: 'month',
      modelType: 'yyyy-MM',
      modelValue: '2026-08',
      required: false,
    })
    await flushPromises()
    expect((w.get('input').element as HTMLInputElement).value).toBe('agosto de 2026')
    w.getComponent({ name: 'VueDatePicker' }).vm.$emit('update:model-value', '2026-09')
    await flushPromises()
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['2026-09'])
  })
  it('data com hora usa 24h e mantém o formato local esperado pela API', async () => {
    const w = render({
      mode: 'datetime',
      modelType: "yyyy-MM-dd'T'HH:mm",
      modelValue: '2026-08-11T14:30',
    })
    await flushPromises()
    expect((w.get('input').element as HTMLInputElement).value).toBe('11/08/2026 14:30')
    expect(w.getComponent({ name: 'VueDatePicker' }).props('is24')).toBe(true)
    expect(w.getComponent({ name: 'VueDatePicker' }).props('autoApply')).toBe(false)
    w.getComponent({ name: 'VueDatePicker' }).vm.$emit('update:model-value', '2026-08-12T15:45')
    await flushPromises()
    expect(w.emitted('change')?.at(-1)).toEqual(['2026-08-12T15:45'])
  })
  it('preserva limites, disabled e limpeza sem trocar o contrato string por null', async () => {
    const w = render({
      modelType: 'yyyy-MM-dd',
      modelValue: '2026-08-11',
      minDate: '2026-08-01',
      maxDate: '2026-08-31',
      disabled: true,
    })
    await flushPromises()
    const dp = w.getComponent({ name: 'VueDatePicker' })
    expect(dp.props('minDate')).toEqual(new Date(2026, 7, 1))
    expect(dp.props('maxDate')).toEqual(new Date(2026, 7, 31))
    expect(w.get('input').attributes('disabled')).toBeDefined()
    dp.vm.$emit('update:model-value', null)
    await flushPromises()
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual([''])
  })
  it('sincronizar datas externas não aciona filtros ou altera a seleção ativa', async () => {
    const w = render({ modelType: 'yyyy-MM-dd', modelValue: '2026-08-01' })
    await flushPromises()
    await w.setProps({ modelValue: '2026-09-01' })
    await flushPromises()
    expect((w.get('input').element as HTMLInputElement).value).toBe('01/09/2026')
    expect(w.emitted('update:modelValue')).toBeUndefined()
    expect(w.emitted('change')).toBeUndefined()
  })
  it('mantém popup no diálogo e preserva o nome acessível do campo', async () => {
    const host = document.createElement('div')
    host.setAttribute('role', 'dialog')
    host.innerHTML = '<label for="dp-input-parcela">Vencimento da parcela</label>'
    document.body.appendChild(host)
    hosts.push(host)
    const w = render({ id: 'parcela', modelType: 'yyyy-MM-dd', modelValue: '2026-08-11' }, host)
    await flushPromises()
    expect(w.get('input').attributes('aria-label')).toBe('Vencimento da parcela')
    await w.get('input').trigger('click')
    await flushPromises()
    expect(host.querySelector(':scope > .dp__outer_menu_wrap .form-calendar-menu')).not.toBeNull()
    expect(w.element.querySelector('.form-calendar-menu')).toBeNull()
  })
  it('calendário e opções de período têm textos e nomes acessíveis em português', async () => {
    const w = render({ range: true, required: false })
    await flushPromises()
    await w.get('input').trigger('click')
    await flushPromises()
    expect(document.body.textContent).toContain('Hoje')
    expect(document.body.textContent).toContain('Esta semana')
    expect(document.querySelector('[aria-label="Próximo mês"]')).not.toBeNull()
    expect(document.querySelector('[aria-label="Mês anterior"]')).not.toBeNull()
  })
  it('abre fora do contêiner rolável sem criar altura ou rolagem interna para o conteúdo', async () => {
    const host = document.createElement('div')
    host.style.cssText = 'overflow-x:auto;max-height:120px'
    document.body.appendChild(host)
    hosts.push(host)
    const w = render({ range: true, required: false }, host)
    await flushPromises()
    await w.get('input').trigger('click')
    await flushPromises()
    expect(host.querySelector('.form-calendar-menu')).toBeNull()
    expect(
      document.body.querySelector(':scope > .dp__outer_menu_wrap .form-calendar-menu'),
    ).not.toBeNull()
    expect(host.style.maxHeight).toBe('120px')
    const today = [...document.querySelectorAll<HTMLElement>('button, [role="button"]')].find(
      (el) => el.textContent?.trim() === 'Hoje',
    )!
    expect(today).toBeDefined()
    today.click()
    await flushPromises()
    const dates = w.emitted('update:modelValue')?.at(-1)?.[0] as Date[]
    expect(dates).toHaveLength(2)
    expect(dates[0].getDate()).toBe(new Date().getDate())
  })
})
