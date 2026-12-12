import { computed, inject, normalizeStyle, provide, type InjectionKey, type Ref, type StyleValue } from 'vue'

export const modalLayerKey: InjectionKey<Ref<number>> = Symbol('modal-layer')

const BASE_MODAL_LAYER = 60
const MODAL_LAYER_STEP = 10

let modalLayerSeed = BASE_MODAL_LAYER

export function allocateModalLayer(parentLayer?: number | null) {
  const minimumLayer = (parentLayer ?? BASE_MODAL_LAYER - MODAL_LAYER_STEP) + MODAL_LAYER_STEP
  modalLayerSeed = Math.max(modalLayerSeed + MODAL_LAYER_STEP, minimumLayer)

  return modalLayerSeed
}

export function usePortalLayer(offset: number, fallback = 50) {
  const currentLayer = inject(modalLayerKey, null)

  return computed(() => {
    return (currentLayer?.value ?? fallback) + offset
  })
}

/** Slotted controls must inherit the surface layer, including explicit ModalView styles. */
export function provideModalContentLayer(fallback: Ref<number>, contentStyle?: () => StyleValue | undefined) {
  const layer = computed(() => {
    // An array also normalizes CSS strings and nested style arrays into an object.
    const style = normalizeStyle([contentStyle?.()])
    const value = style && typeof style === 'object' ? style.zIndex ?? style['z-index'] : undefined
    const explicit = value == null || value === '' ? NaN : Number(value)
    return Number.isFinite(explicit) ? explicit : fallback.value
  })
  provide(modalLayerKey, layer)
  return layer
}
