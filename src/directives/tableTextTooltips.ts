import type { Directive } from 'vue'
import { attachTooltip, dismissTooltipWithin } from './tooltip'

const candidates = '.truncate, [class*="line-clamp-"], [style*="text-overflow"], [style*="line-clamp"]'
const interactive = 'a[href], button, input, select, textarea, [contenteditable="true"]'
const existingTooltip = '[data-grace-area-trigger]'

function isTruncated(el: HTMLElement) {
  const style = getComputedStyle(el)
  const ellipsis = style.textOverflow === 'ellipsis' || el.classList.contains('truncate')
  const clamped = Number(style.getPropertyValue('-webkit-line-clamp')) > 0 || /(?:^|\s)line-clamp-[1-9]/.test(el.className)
  return el.clientWidth > 0 && el.clientHeight > 0 && (
    (ellipsis && el.scrollWidth > el.clientWidth + 1) ||
    (clamped && el.scrollHeight > el.clientHeight + 1)
  )
}

/** Instalação por tabela; observa apenas seus textos, sem componentes por célula. */
export function installTableTextTooltips(root: HTMLElement) {
  const entries = new Map<HTMLElement, { cleanup: () => void; title: string | null; addedTabindex: boolean }>()
  let disposed = false
  let queued = false

  const scan = () => {
    queued = false
    if (disposed) return
    const current = new Set(root.querySelectorAll<HTMLElement>(candidates))
    for (const [el, entry] of entries) {
      if (!current.has(el) || el.closest(existingTooltip) || el.querySelector(existingTooltip)) {
        entry.cleanup()
        if (entry.addedTabindex) el.removeAttribute('tabindex')
        if (entry.title !== null && !el.hasAttribute('title')) el.setAttribute('title', entry.title)
        entries.delete(el)
        resize?.unobserve(el)
      }
    }
    for (const el of current) {
      // EntityLink e controles que já usam AppTooltip conservam sua explicação.
      if (el.closest(existingTooltip) || el.querySelector(existingTooltip)) continue
      let entry = entries.get(el)
      if (!entry) {
        const focusTarget = el.closest<HTMLElement>(interactive) || el
        entry = {
          title: null,
          addedTabindex: false,
          cleanup: attachTooltip(el, () => isTruncated(el) ? el.textContent?.trim() || '' : '', focusTarget),
        }
        entries.set(el, entry)
        resize?.observe(el)
      }
      // O Vue pode reaplicar title em atualizações das linhas. Nunca deixamos
      // o tooltip nativo disputar com o padrão, nem guardamos valores em data-*.
      if (el.hasAttribute('title')) {
        entry.title = el.getAttribute('title')
        el.removeAttribute('title')
      }
      const needsFocus = isTruncated(el) && !el.closest(interactive) && !el.hasAttribute('tabindex')
      if (needsFocus) {
        el.setAttribute('tabindex', '0')
        entry.addedTabindex = true
      } else if (entry.addedTabindex && !isTruncated(el)) {
        el.removeAttribute('tabindex')
        entry.addedTabindex = false
      }
    }
  }
  const schedule = () => {
    if (queued || disposed) return
    queued = true
    queueMicrotask(scan)
  }
  const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
  const mutations = new MutationObserver(() => {
    // Fecha conteúdo antigo ao editar, trocar a página ou remover uma linha.
    dismissTooltipWithin(root)
    schedule()
  })
  scan()
  mutations.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'title'] })
  resize?.observe(root)
  window.addEventListener('resize', schedule)
  return () => {
    disposed = true
    mutations.disconnect()
    resize?.disconnect()
    window.removeEventListener('resize', schedule)
    for (const [el, entry] of entries) {
      entry.cleanup()
      if (entry.addedTabindex) el.removeAttribute('tabindex')
      if (entry.title !== null && !el.hasAttribute('title')) el.setAttribute('title', entry.title)
    }
    entries.clear()
  }
}

const cleanups = new WeakMap<HTMLElement, () => void>()
export const vTableTextTooltips: Directive<HTMLElement> = {
  mounted(el) { cleanups.set(el, installTableTextTooltips(el)) },
  beforeUnmount(el) { cleanups.get(el)?.(); cleanups.delete(el) },
}
