<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import { injectSelectRootContext } from 'reka-ui'
import { selectValidationKey } from './validation'

const root = injectSelectRootContext()
const validation = inject(selectValidationKey)!
const control = ref<HTMLInputElement | null>(null)
const form = computed(() => root.triggerElement.value?.closest('form'))
const filled = computed(() => {
  const value = root.modelValue.value
  return Array.isArray(value) ? value.length > 0 : value != null && value !== ''
})
watch([filled, validation.required, () => root.disabled?.value], () => {
  validation.invalid.value = false
})
watch(form, (element, _, onCleanup) => {
  const onReset = () => {
    validation.invalid.value = false
    // O reset nativo ocorre depois do evento; sincroniza com o modelo mantido pelo Select.
    void nextTick(() => {
      if (control.value) control.value.value = filled.value ? 'selected' : ''
    })
  }
  element?.addEventListener('reset', onReset)
  onCleanup(() => element?.removeEventListener('reset', onReset))
})
function onInvalid(event: Event) {
  event.preventDefault()
  validation.invalid.value = true
  const input = event.target as HTMLInputElement
  // A validação HTML dispara para todos os campos inválidos; foca somente o primeiro.
  const firstInvalid = Array.from(input.form?.elements ?? []).find((element) => {
    const field = element as HTMLInputElement
    return field.willValidate && !field.validity.valid
  })
  if (firstInvalid === input) root.triggerElement.value?.focus()
}
</script>

<template>
  <!-- Sem name: preserva o FormData do select nativo do Reka, sem duplicar valores. -->
  <input
    v-if="form && validation.required.value"
    ref="control"
    data-select-validation
    type="text"
    class="sr-only"
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    required
    :disabled="root.disabled?.value"
    :value="filled ? 'selected' : ''"
    @invalid="onInvalid"
  />
  <span v-if="validation.invalid.value" :id="validation.messageId" role="alert" class="sr-only"
    >Selecione uma opção neste campo.</span
  >
</template>
