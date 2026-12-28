<script setup lang="ts">
import { useId } from 'vue'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import { Label } from '@/components/ui/label'
import { useContasFinanceirasStore } from '@/stores/lancamentos/useContasFinanceiras'

const store = useContasFinanceirasStore()
const id = useId()

function selecionarMes(value: unknown) {
  if (typeof value === 'string' && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value)) {
    store.filters.previsaoMes = value
  }
}
</script>

<template>
  <div class="w-full min-w-0 sm:w-56">
    <Label class="sr-only" :for="`dp-input-${id}`">Mês da previsão de saldo</Label>
    <Calendarpicker
      :id="id"
      :model-value="store.filters.previsaoMes"
      @update:model-value="selecionarMes"
      mode="month"
      model-type="yyyy-MM"
      :clearable="false"
      :required="false"
    />
  </div>
</template>
