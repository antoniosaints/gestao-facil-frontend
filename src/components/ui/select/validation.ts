import type { ComputedRef, InjectionKey, Ref } from 'vue'

export const selectValidationKey: InjectionKey<{
  required: ComputedRef<boolean>
  invalid: Ref<boolean>
  messageId: string
}> = Symbol('select-validation')
