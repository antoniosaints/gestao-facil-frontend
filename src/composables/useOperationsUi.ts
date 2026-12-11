import { computed, inject, type ComputedRef, type InjectionKey } from 'vue'

/** Leva o escopo visual privado para conteúdos renderizados em portais. */
export const operationsUiKey: InjectionKey<ComputedRef<boolean>> = Symbol('operations-ui')
export function useOperationsUiEnabled() {
  return inject(operationsUiKey, computed(() => false))
}
export function useOperationsUi() {
  const enabled = useOperationsUiEnabled()
  return computed(() => ({ 'operations-dialog': enabled.value }))
}
