import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { h, ref, withDirectives } from 'vue'
import { vTooltip } from './tooltip'
import Table from '@/components/ui/table/Table.vue'
import { AppTooltip } from '@/components/ui/tooltip'
import { useMonetaryVisibility } from '@/utils/monetaryVisibility'
import { installTableTextTooltips } from './tableTextTooltips'

let dispose: (() => void) | undefined
const money = useMonetaryVisibility()

beforeEach(() => { vi.useFakeTimers(); money.setHidden(false) })
afterEach(() => {
  dispose?.()
  dispose = undefined
  money.setHidden(false)
  document.body.replaceChildren()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

enableAutoUnmount(afterEach)

function metrics(el: HTMLElement, width = 100, scrollWidth = 400, height = 20, scrollHeight = 20) {
  Object.defineProperties(el, {
    clientWidth: { configurable: true, value: width },
    scrollWidth: { configurable: true, value: scrollWidth },
    clientHeight: { configurable: true, value: height },
    scrollHeight: { configurable: true, value: scrollHeight },
  })
}

function fixture(html = '<span class="truncate" title="Nome completo do cliente">Nome completo do cliente</span>') {
  const root = document.createElement('table')
  root.innerHTML = `<tbody><tr><td>${html}</td></tr></tbody>`
  document.body.appendChild(root)
  const text = root.querySelector<HTMLElement>('.truncate, .line-clamp-2')!
  metrics(text)
  return { root, text }
}
function visibleTooltip() {
  const tip = document.querySelector<HTMLElement>('#app-directive-tooltip')
  return tip?.style.display === 'block' ? tip : null
}
async function hover(el: HTMLElement) {
  el.dispatchEvent(new MouseEvent('mouseenter'))
  await vi.advanceTimersByTimeAsync(200)
}

it('substitui title pelo padrão, mostra o texto completo e escapa do overflow da tabela', async () => {
  const { root, text } = fixture()
  root.style.overflow = 'hidden'
  text.setAttribute('aria-describedby', 'descricao-original')
  dispose = installTableTextTooltips(root)
  expect(text.hasAttribute('title')).toBe(false)
  await hover(text)
  const tip = visibleTooltip()!
  expect(tip.textContent).toBe('Nome completo do cliente')
  expect(tip.parentElement).toBe(document.body)
  expect(tip.getAttribute('role')).toBe('tooltip')
  expect(tip.className).toContain('bg-primary')
  expect(tip.style.overflowWrap).toBe('anywhere')
  expect(text.getAttribute('aria-describedby')).toBe(`descricao-original ${tip.id}`)
  text.click()
  expect(visibleTooltip()).toBeNull()
  expect(text.getAttribute('aria-describedby')).toBe('descricao-original')
})

it('não adiciona parada de teclado ou tooltip quando o texto cabe na célula', async () => {
  const { root, text } = fixture()
  metrics(text, 500, 400)
  dispose = installTableTextTooltips(root)
  expect(text.hasAttribute('tabindex')).toBe(false)
  await hover(text)
  expect(visibleTooltip()).toBeNull()
})

it('permite ler textos cortados por teclado e dispensar com Escape sem perder o foco', () => {
  const { root, text } = fixture()
  dispose = installTableTextTooltips(root)
  expect(text.getAttribute('tabindex')).toBe('0')
  text.focus()
  expect(visibleTooltip()?.textContent).toBe(text.textContent)
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  expect(visibleTooltip()).toBeNull()
  expect(text.hasAttribute('aria-describedby')).toBe(false)
  expect(document.activeElement).toBe(text)
})

it('também revela descrições limitadas a várias linhas', async () => {
  const { root, text } = fixture('<p class="line-clamp-2">Descrição longa com várias linhas e detalhes</p>')
  metrics(text, 200, 200, 40, 100)
  dispose = installTableTextTooltips(root)
  await hover(text)
  expect(visibleTooltip()?.textContent).toBe(text.textContent)
})

it('acompanha edição e troca de página sem reter o texto da linha anterior', async () => {
  const { root, text } = fixture()
  dispose = installTableTextTooltips(root)
  await hover(text)
  text.textContent = 'Cliente atualizado'
  text.setAttribute('title', 'Cliente atualizado')
  await flushPromises()
  expect(visibleTooltip()).toBeNull()
  expect(text.hasAttribute('title')).toBe(false)
  await hover(text)
  expect(visibleTooltip()?.textContent).toBe('Cliente atualizado')
  const next = document.createElement('span')
  next.className = 'truncate'
  next.textContent = 'Cliente da próxima página'
  metrics(next)
  text.replaceWith(next)
  await flushPromises()
  expect(visibleTooltip()).toBeNull()
  expect(text.hasAttribute('tabindex')).toBe(false)
  expect(next.getAttribute('tabindex')).toBe('0')
  await hover(next)
  expect(visibleTooltip()?.textContent).toBe(next.textContent)
})

it('reavalia o corte ao redimensionar e deixa de exibir informações que já cabem', async () => {
  const { root, text } = fixture()
  dispose = installTableTextTooltips(root)
  await hover(text)
  metrics(text, 500, 400)
  window.dispatchEvent(new Event('resize'))
  await flushPromises()
  expect(text.hasAttribute('tabindex')).toBe(false)
  expect(visibleTooltip()).toBeNull()
  await hover(text)
  expect(visibleTooltip()).toBeNull()
})

it('respeita o olho de privacidade inclusive quando o valor é ocultado com o tooltip aberto', async () => {
  const { root, text } = fixture('<span class="truncate">Contrato mensal · R$ 1.234,56</span>')
  dispose = installTableTextTooltips(root)
  await hover(text)
  expect(visibleTooltip()?.textContent).toContain('1.234,56')
  money.setHidden(true)
  expect(document.querySelector('#app-directive-tooltip')?.textContent).toBe('')
  expect(text.hasAttribute('aria-describedby')).toBe(false)
  await hover(text)
  expect(visibleTooltip()?.textContent).toBe('Contrato mensal · R$ ••••')
  money.setHidden(false)
  await hover(text)
  expect(visibleTooltip()?.textContent).toContain('1.234,56')
})

it('preserva cliques e foco de links e botões com texto cortado dentro deles', () => {
  const { root, text } = fixture('<button><span class="truncate">Abrir lançamento com descrição longa</span></button>')
  const button = root.querySelector('button')!
  const click = vi.fn()
  button.addEventListener('click', click)
  dispose = installTableTextTooltips(root)
  expect(text.hasAttribute('tabindex')).toBe(false)
  button.focus()
  expect(visibleTooltip()?.textContent).toBe(text.textContent)
  expect(button.hasAttribute('aria-describedby')).toBe(true)
  button.click()
  expect(click).toHaveBeenCalledOnce()
  expect(visibleTooltip()).toBeNull()
})

it('mantém o foco dos textos independente de linhas que também têm ação de teclado', () => {
  const { root, text } = fixture()
  const row = root.querySelector('tr')!
  row.tabIndex = 0
  dispose = installTableTextTooltips(root)
  expect(text.getAttribute('tabindex')).toBe('0')
  row.focus()
  expect(visibleTooltip()).toBeNull()
  text.focus()
  expect(visibleTooltip()?.textContent).toBe(text.textContent)
})

it('remove listeners, foco adicionado e abertura pendente ao desmontar', async () => {
  const { root, text } = fixture()
  text.dispatchEvent(new MouseEvent('mouseenter'))
  dispose = installTableTextTooltips(root)
  text.dispatchEvent(new MouseEvent('mouseenter'))
  dispose()
  dispose = undefined
  await vi.advanceTimersByTimeAsync(300)
  expect(visibleTooltip()).toBeNull()
  expect(text.hasAttribute('tabindex')).toBe(false)
  text.dispatchEvent(new MouseEvent('mouseenter'))
  await vi.advanceTimersByTimeAsync(300)
  expect(visibleTooltip()).toBeNull()
})

describe('integração com a tabela compartilhada', () => {
  it('instala o tooltip nas células renderizadas por slots', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(400)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(20)
    const wrapper = mount(Table, {
      attachTo: document.body,
      slots: { default: () => h('tbody', [h('tr', [h('td', [h('span', { class: 'truncate' }, 'Nome extenso')])])]) },
    })
    const text = wrapper.get('span')
    await text.trigger('mouseenter')
    await vi.advanceTimersByTimeAsync(200)
    expect(visibleTooltip()?.textContent).toBe('Nome extenso')
  })

  it('preserva os tooltips existentes dos links sem abrir um segundo balão', async () => {
    const wrapper = mount(Table, {
      attachTo: document.body,
      slots: { default: () => h('tbody', [h('tr', [h('td', [
        h(AppTooltip, { text: 'Abrir cliente: Nome extenso' }, {
          default: () => h('a', { href: '#cliente' }, [h('span', { class: 'truncate' }, 'Nome extenso')]),
        }),
      ])])]) },
    })
    const text = wrapper.get('span').element as HTMLElement
    metrics(text)
    await hover(text)
    expect(visibleTooltip()).toBeNull()
    ;(wrapper.get('a').element as HTMLElement).focus()
    await flushPromises()
    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain('Abrir cliente')
  })
})

it('preserva os tooltips leves dos controles e lê o texto atualizado ao reabrir', async () => {
  const label = ref('Atualizar registros')
  const click = vi.fn()
  const wrapper = mount({
    setup: () => () => withDirectives(h('button', { onClick: click }, 'Atualizar'), [[vTooltip, label.value]]),
  }, { attachTo: document.body })
  const button = wrapper.get('button').element
  button.focus()
  expect(visibleTooltip()?.textContent).toBe('Atualizar registros')
  label.value = 'Atualizar dados do período selecionado'
  await flushPromises()
  expect(visibleTooltip()).toBeNull()
  await hover(button)
  expect(visibleTooltip()?.textContent).toBe(label.value)
  button.click()
  expect(click).toHaveBeenCalledOnce()
  expect(visibleTooltip()).toBeNull()
})
