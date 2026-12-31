import { watch, type Directive } from 'vue'
import { maskMonetaryText, useMonetaryVisibility } from '@/utils/monetaryVisibility'

// Um único balão, com o estilo do AppTooltip, evita montar uma árvore de
// componentes por célula nas listagens e escapa do overflow da tabela.
const SHOW_DELAY = 200
let bubble: HTMLDivElement | null = null
let active: HTMLElement | null = null
let pending: HTMLElement | null = null
let listening = false
let timer: ReturnType<typeof setTimeout> | undefined
let closeTimer: ReturnType<typeof setTimeout> | undefined

function cancelTimers() {
  clearTimeout(timer)
  clearTimeout(closeTimer)
}

function hide() {
  cancelTimers()
  if (active && bubble) {
    const ids = (active.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== bubble!.id)
    if (ids.length) active.setAttribute('aria-describedby', ids.join(' '))
    else active.removeAttribute('aria-describedby')
  }
  active = null
  pending = null
  if (bubble) {
    bubble.style.display = 'none'
    bubble.textContent = ''
  }
}

export function dismissTooltipWithin(root: HTMLElement) {
  if ((active && root.contains(active)) || (pending && root.contains(pending))) hide()
}

function ensureListeners() {
  if (listening) return
  listening = true
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide() })
  window.addEventListener('scroll', hide, true)
  window.addEventListener('resize', hide)
}

function ensureBubble(): HTMLDivElement {
  if (bubble?.isConnected) return bubble
  const el = document.createElement('div')
  el.id = 'app-directive-tooltip'
  el.className = 'fixed rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground shadow-md whitespace-pre-line break-words text-left leading-relaxed'
  el.setAttribute('role', 'tooltip')
  el.style.zIndex = '9999'
  el.style.maxWidth = 'min(24rem, calc(100vw - 1.5rem))'
  el.style.overflowWrap = 'anywhere'
  el.style.display = 'none'
  el.addEventListener('mouseenter', cancelTimers)
  el.addEventListener('mouseleave', hide)
  document.body.appendChild(el)
  bubble = el
  return el
}

function show(anchor: HTMLElement, target: HTMLElement, text: string) {
  hide()
  const b = ensureBubble()
  active = target
  b.textContent = maskMonetaryText(text)
  b.style.display = 'block'
  const ids = new Set((target.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean))
  ids.add(b.id)
  target.setAttribute('aria-describedby', [...ids].join(' '))

  const rect = anchor.getBoundingClientRect()
  const box = b.getBoundingClientRect()
  const margin = 12
  const left = Math.max(margin, Math.min(rect.left + rect.width / 2 - box.width / 2, window.innerWidth - box.width - margin))
  const top = rect.top - box.height - 6 >= margin ? rect.top - box.height - 6 : rect.bottom + 6
  b.style.left = `${Math.round(left)}px`
  b.style.top = `${Math.round(Math.max(margin, Math.min(top, window.innerHeight - box.height - margin)))}px`
}

watch(useMonetaryVisibility().hidden, hide, { flush: 'sync' })

/** Texto lido ao abrir: paginação, edição e ocultação de valores não deixam conteúdo antigo. */
export function attachTooltip(anchor: HTMLElement, readText: () => string, focusTarget = anchor) {
  ensureListeners()
  const close = () => {
    if (pending === anchor || active === focusTarget) hide()
  }
  const open = (immediate = false) => {
    close()
    if (!readText().trim()) return
    hide()
    pending = anchor
    const display = () => {
      pending = null
      const text = readText()
      if (anchor.isConnected && text.trim()) show(anchor, focusTarget, text)
    }
    if (immediate) display()
    else {
      cancelTimers()
      timer = setTimeout(display, SHOW_DELAY)
    }
  }
  const enter = () => open()
  const leave = () => {
    if (pending === anchor) close()
    else if (active === focusTarget) closeTimer = setTimeout(close, 120)
  }
  const focus = () => open(true)
  anchor.addEventListener('mouseenter', enter)
  anchor.addEventListener('mouseleave', leave)
  focusTarget.addEventListener('focus', focus, true)
  focusTarget.addEventListener('blur', close, true)
  focusTarget.addEventListener('click', close)
  return () => {
    close()
    anchor.removeEventListener('mouseenter', enter)
    anchor.removeEventListener('mouseleave', leave)
    focusTarget.removeEventListener('focus', focus, true)
    focusTarget.removeEventListener('blur', close, true)
    focusTarget.removeEventListener('click', close)
  }
}

type TipEl = HTMLElement & { __tipText?: string; __tipCleanup?: () => void }
export const vTooltip: Directive<TipEl, string | null | undefined> = {
  mounted(el, binding) {
    el.__tipText = binding.value == null ? '' : String(binding.value)
    el.__tipCleanup = attachTooltip(el, () => el.__tipText || '')
  },
  updated(el, binding) {
    const text = binding.value == null ? '' : String(binding.value)
    if (text !== el.__tipText && active === el) hide()
    el.__tipText = text
  },
  beforeUnmount(el) { el.__tipCleanup?.() },
}
export default vTooltip
