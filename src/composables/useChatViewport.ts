import { onMounted, onUnmounted, reactive } from 'vue'

/** Acompanha apenas o viewport, inclusive quando o teclado reduz a área visível. */
export function useChatViewport(onResize?: () => void) {
  const viewport = reactive({ width: 0, height: 0, offsetTop: 0, bottomInset: 0 })
  const visual = window.visualViewport
  function update() {
    viewport.width = visual?.width ?? window.innerWidth
    viewport.height = visual?.height ?? window.innerHeight
    viewport.offsetTop = visual?.offsetTop ?? 0
    viewport.bottomInset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
    onResize?.()
  }
  onMounted(() => {
    update()
    window.addEventListener('resize', update, { passive: true })
    visual?.addEventListener('resize', update, { passive: true })
    visual?.addEventListener('scroll', update, { passive: true })
  })
  onUnmounted(() => {
    window.removeEventListener('resize', update)
    visual?.removeEventListener('resize', update)
    visual?.removeEventListener('scroll', update)
  })
  return viewport
}
