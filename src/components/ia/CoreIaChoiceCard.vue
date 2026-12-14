<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import { Search, Check, X } from 'lucide-vue-next'
import {
  GeminiRepository,
  type CoreIaChoice,
  type CoreIaChoiceValues,
} from '@/repositories/gemini-repository'
import type { SelectAjaxQuery } from '@/components/formulario/select-ajax'
const props = defineProps<{ choice: CoreIaChoice; busy?: boolean }>()
const emit = defineEmits<{
  submit: [decision: 'select' | 'cancel', recordId?: number, values?: CoreIaChoiceValues]
}>()
const selected = ref<string | number | null>(props.choice.draft?.recordId ?? null)
const selectedLabel = ref(props.choice.draft?.label ?? '')
const values = ref<Record<string, string | number>>(
  props.choice.draft?.values ??
    Object.fromEntries(props.choice.fields.map((f) => [f.name, f.value ?? ''])),
)
watch(
  [selected, selectedLabel, values],
  () => {
    props.choice.draft = {
      recordId: selected.value,
      label: selectedLabel.value,
      values: { ...values.value },
    }
  },
  { deep: true },
)
const error = ref('')
const disabled = computed(
  () => props.busy || props.choice.state === 'done' || props.choice.state === 'paused',
)
const restock = computed(() => props.choice.fields.some((f) => f.name === 'quantidade'))
const recordLabel = computed(() =>
  props.choice.title.replace('Selecionar ', '').replace(/^./, (c) => c.toLocaleUpperCase()),
)
async function load(query: SelectAjaxQuery) {
  return GeminiRepository.lookup(props.choice.id, query)
}
function confirm() {
  if (!selected.value || disabled.value) return
  error.value = ''
  const parsed: CoreIaChoiceValues = {}
  for (const field of props.choice.fields) {
    const raw = values.value[field.name]
    if (raw === '' || raw == null) {
      if (field.required) {
        error.value = `Informe ${field.label.toLowerCase()}.`
        return
      }
      continue
    }
    if (field.type === 'number') {
      const value = Number(String(raw).replace(',', '.'))
      if (!Number.isFinite(value) || (field.name === 'quantidade' ? value <= 0 : value < 0)) {
        error.value = `Confira ${field.label.toLowerCase()}.`
        return
      }
      if (field.name === 'quantidade') parsed.quantidade = value
      else if (field.name === 'valor') parsed.valor = value
    } else parsed.nota = String(raw).trim()
  }
  emit('submit', 'select', Number(selected.value), parsed)
}
</script>
<template>
  <section
    class="mt-3 space-y-4 rounded-xl bg-background/80 p-3 sm:p-4"
    :aria-label="choice.title"
    :data-choice-id="choice.id"
  >
    <div class="flex items-start gap-2.5">
      <Search class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div>
        <h3 class="text-sm font-semibold">{{ choice.title }}</h3>
        <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
          {{
            restock
              ? 'Pesquise pelo nome, variante ou código e confira os dados da entrada.'
              : 'Pesquise e escolha o cadastro que deseja usar.'
          }}
        </p>
      </div>
    </div>
    <template v-if="choice.state !== 'done'">
      <div class="space-y-1.5">
        <Label :id="`choice-label-${choice.id}`">{{ recordLabel }}</Label>
        <Select2Ajax
          v-model="selected"
          v-model:label="selectedLabel"
          :load-options="load"
          :initial-search="choice.query"
          :disabled="disabled"
          :use-placeholder-as-label="false"
          :aria-labelledby="`choice-label-${choice.id}`"
          :aria-label="choice.title"
          placeholder="Pesquisar e selecionar…"
          allow-clear
        />
      </div>
      <div v-if="choice.fields.length" class="grid gap-3 sm:grid-cols-2">
        <div
          v-for="field in choice.fields"
          :key="field.name"
          class="space-y-1.5"
          :class="field.name === 'nota' ? 'sm:col-span-2' : ''"
        >
          <Label :for="`${choice.id}-${field.name}`">{{ field.label }}</Label>
          <Input
            :id="`${choice.id}-${field.name}`"
            v-model="values[field.name]"
            type="text"
            :inputmode="field.type === 'number' ? 'decimal' : 'text'"
            :required="field.required"
            :disabled="disabled"
            :maxlength="field.type === 'text' ? 180 : 20"
            :placeholder="field.required ? 'Informe a quantidade' : 'Opcional'"
            class="text-base sm:text-sm"
          />
        </div>
      </div>
      <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>
      <div class="flex flex-wrap gap-2">
        <Button type="button" class="min-h-11" :disabled="disabled || !selected" @click="confirm"
          ><Check class="size-4" aria-hidden="true" />{{
            restock ? 'Preparar revisão' : 'Usar seleção'
          }}</Button
        >
        <Button
          type="button"
          variant="ghost"
          class="min-h-11"
          :disabled="disabled"
          @click="emit('submit', 'cancel')"
          ><X class="size-4" aria-hidden="true" />Cancelar</Button
        >
      </div>
      <p class="text-xs leading-relaxed text-muted-foreground">
        {{
          restock
            ? 'O estoque só muda após confirmar a revisão.'
            : 'Confirme a escolha para continuar a conversa.'
        }}
      </p>
    </template>
    <p v-else class="text-sm text-muted-foreground">
      {{
        selectedLabel
          ? `Seleção encerrada: ${selectedLabel}`
          : 'Seleção encerrada. Continue pela conversa.'
      }}
    </p>
  </section>
</template>
