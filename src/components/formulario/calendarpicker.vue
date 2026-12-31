<script setup lang="ts">
import { computed, ref, shallowRef, onMounted, useAttrs, watch, getCurrentInstance } from 'vue'
import DatePicker, { type ModelValue, type DatePickerInstance } from '@vuepic/vue-datepicker'
import { ptBR } from 'date-fns/locale'
import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  endOfYear,
  startOfDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subMonths,
} from 'date-fns'
import { usePortalLayer } from './modal-layer'

defineOptions({ inheritAttrs: false })
interface Props {
  placeholder?: string
  modelValue?: ModelValue
  /** Sem modelType, preserva o contrato legado de Date/Date[]. */
  modelType?: string
  mode?: 'date' | 'month' | 'datetime'
  id?: string
  name?: string
  disabled?: boolean
  readonly?: boolean
  /** Centraliza o popup fora de modais; sem isso, ele fica ancorado ao campo. */
  teleport?: boolean
  required?: boolean
  range?: boolean
  autoApply?: boolean
  minDate?: Date | string | number | null
  maxDate?: Date | string | number | null
}
const props = withDefaults(defineProps<Props>(), {
  modelValue: null,
  mode: 'date',
  teleport: false,
  required: true,
  range: false,
  autoApply: true,
  minDate: null,
  maxDate: null,
})
const attrs = useAttrs()
const layer = usePortalLayer(8)
const emit = defineEmits(['update:modelValue', 'range-end', 'change'])
const picker = ref<DatePickerInstance>(null)
const menuHost = shallowRef<HTMLElement | null>(null)
const nativeLabel = ref('')
const menuClass = `form-calendar-instance-${getCurrentInstance()?.uid ?? 0}`
onMounted(() => {
  const root = picker.value?.$el as HTMLElement | undefined
  menuHost.value = root?.closest<HTMLElement>('[role="dialog"]') ?? null
  nativeLabel.value = Array.from(root?.querySelector<HTMLInputElement>('input')?.labels || [])
    .map((label) => label.textContent?.trim() || '')
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
})
/** Dentro de modais, mantém foco e cliques no diálogo; nas páginas, usa o body. */
function popupPosition(input: HTMLElement | undefined): Record<string, string | number> {
  const host = menuHost.value
  if (!host || !input) return {}
  const origin = host.getBoundingClientRect()
  const trigger = input.getBoundingClientRect()
  const menu = host.querySelector<HTMLElement>(`.${menuClass}`)?.getBoundingClientRect()
  const width = menu?.width || 280,
    height = menu?.height || 320
  const viewportWidth = document.documentElement.clientWidth
  const left = Math.max(8, Math.min(trigger.left, viewportWidth - width - 8))
  const below = window.innerHeight - trigger.bottom
  const top = Math.max(
    8,
    Math.min(
      below >= height || below >= trigger.top ? trigger.bottom + 8 : trigger.top - height - 8,
      window.innerHeight - height - 8,
    ),
  )
  // Um ancestral com transform/contain/will-change muda a origem de position:fixed.
  let fixedTop = 0,
    fixedLeft = 0
  for (let el: HTMLElement | null = host; el; el = el.parentElement) {
    const style = getComputedStyle(el)
    if (
      style.transform !== 'none' ||
      style.perspective !== 'none' ||
      style.filter !== 'none' ||
      /transform|perspective|filter/.test(style.willChange) ||
      /paint|layout|strict|content/.test(style.contain)
    ) {
      const box = el.getBoundingClientRect()
      fixedTop = box.top + el.clientTop
      fixedLeft = box.left + el.clientLeft
      break
    }
  }
  return {
    top: `${top - origin.top - host.clientTop}px`,
    left: `${left - origin.left - host.clientLeft}px`,
    zIndex: layer.value,
    '--form-calendar-origin-top': `${fixedTop}px`,
    '--form-calendar-origin-left': `${fixedLeft}px`,
  }
}
const displayFormat = computed(() =>
  props.mode === 'month'
    ? "MMMM 'de' yyyy"
    : props.mode === 'datetime'
      ? 'dd/MM/yyyy HH:mm'
      : 'dd/MM/yyyy',
)
const placeholder = computed(
  () =>
    props.placeholder ||
    (props.mode === 'month'
      ? 'Selecione o mês'
      : props.mode === 'datetime'
        ? 'Selecione a data e o horário'
        : 'Selecione a data'),
)

/** Um dia civil nunca deve ser interpretado como meia-noite UTC. */
function localDate(value: ModelValue): ModelValue {
  if (typeof value !== 'string') return value
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : value
}
function bound(value: Props['minDate']): Date | string | undefined {
  if (value == null || value === '') return undefined
  if (typeof value === 'number') return new Date(value)
  return localDate(value) as Date | string
}
const data = ref<ModelValue>(props.modelType ? props.modelValue : localDate(props.modelValue))
function setValue(value: ModelValue) {
  const next = props.modelType && value == null ? '' : value
  data.value = next
  emit('update:modelValue', next)
  emit('change', next)
}
watch(
  () => props.modelValue,
  (value) => {
    data.value = props.modelType ? value : localDate(value)
  },
)
const presetDates = [
  { label: 'Ontem', value: [startOfDay(subDays(new Date(), 1)), endOfDay(subDays(new Date(), 1))] },
  { label: 'Hoje', value: [startOfDay(new Date()), endOfDay(new Date())] },
  {
    label: 'Amanhã',
    value: [startOfDay(subDays(new Date(), -1)), endOfDay(subDays(new Date(), -1))],
  },
  {
    label: 'Esta semana',
    value: [
      startOfWeek(new Date(), { weekStartsOn: 0 }),
      endOfWeek(new Date(), { weekStartsOn: 0 }),
    ],
  },
  { label: 'Este mês', value: [startOfMonth(new Date()), endOfMonth(new Date())] },
  {
    label: 'Mês passado',
    value: [startOfMonth(subMonths(new Date(), 1)), endOfMonth(subMonths(new Date(), 1))],
  },
  { label: 'Este ano', value: [startOfYear(new Date()), endOfYear(new Date())] },
]
const timeLabel = (type: string) =>
  (({ hours: 'horas', minutes: 'minutos', seconds: 'segundos' }) as Record<string, string>)[type] ||
  'horário'
const ariaLabels = computed(() => ({
  input: attrs['aria-label']
    ? String(attrs['aria-label'])
    : nativeLabel.value
      ? nativeLabel.value
      : placeholder.value,
  menu: 'Calendário',
  calendarWrap: 'Seleção de data',
  calendarDays: 'Dias do calendário',
  nextMonth: 'Próximo mês',
  prevMonth: 'Mês anterior',
  nextYear: 'Próximo ano',
  prevYear: 'Ano anterior',
  openYearsOverlay: 'Escolher ano',
  openMonthsOverlay: 'Escolher mês',
  clearInput: 'Limpar data',
  calendarIcon: 'Abrir calendário',
  openTimePicker: 'Selecionar horário',
  closeTimePicker: 'Voltar ao calendário',
  timePicker: 'Horário',
  toggleOverlay: 'Alternar seleção',
  incrementValue: (type: string) => `Aumentar ${timeLabel(type)}`,
  decrementValue: (type: string) => `Diminuir ${timeLabel(type)}`,
  openTpOverlay: (type: string) => `Escolher ${timeLabel(type)}`,
  timeOverlay: (type: string) => `Seleção de ${timeLabel(type)}`,
  monthPicker: () => 'Escolher mês',
  yearPicker: () => 'Escolher ano',
  day: ({ value }: { value: Date }) =>
    new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(value),
}))
defineExpose({
  open: () => picker.value?.openMenu(),
  close: () => picker.value?.closeMenu(),
  focus: () => picker.value?.openMenu(),
})
</script>

<template>
  <DatePicker
    ref="picker"
    v-bind="{ ...attrs, ...(range ? { presetDates } : {}) }"
    :model-value="data"
    @update:model-value="setValue"
    class="form-datepicker min-w-0 w-full max-w-full"
    :style="{ '--form-calendar-layer': String(layer) }"
    :uid="id"
    :name="name"
    :disabled="disabled"
    :readonly="readonly"
    :placeholder="placeholder"
    :auto-position="true"
    :teleport="menuHost || 'body'"
    :alt-position="menuHost ? popupPosition : undefined"
    :teleport-center="teleport && !menuHost"
    :range="range"
    @range-end="emit('range-end', data)"
    :required="required"
    locale="pt-BR"
    :format-locale="ptBR"
    :format="displayFormat"
    :preview-format="displayFormat"
    :model-type="modelType"
    :month-picker="mode === 'month'"
    :enable-time-picker="mode === 'datetime'"
    :is24="true"
    :aria-labels="ariaLabels"
    cancel-text="Cancelar"
    select-text="Selecionar"
    :transitions="false"
    :auto-apply="mode === 'datetime' ? false : autoApply"
    :ui="{ menu: `form-calendar-menu ${menuClass}`, input: 'form-calendar-input' }"
    :min-date="bound(minDate)"
    :max-date="bound(maxDate)"
    :week-start="0"
    :month-change-on-scroll="false"
  >
    <template v-if="range" #preset-date-range-button="{ label, value, presetDate }">
      <span
        role="button"
        :tabindex="0"
        @click="presetDate(value)"
        @keyup.enter.prevent="presetDate(value)"
        @keyup.space.prevent="presetDate(value)"
        >{{ label }}</span
      >
    </template>
  </DatePicker>
</template>

<style>
/* Só o popup sai da área rolável. O formulário mantém seu scroll e seu tamanho. */
[role='dialog']:has(> .dp__outer_menu_wrap .form-calendar-menu) {
  overflow: visible !important;
}

.form-datepicker {
  min-inline-size: 0;
  max-inline-size: 100%;
}
.form-datepicker .dp__input_wrap,
.form-datepicker .dp__input {
  min-inline-size: 0;
  max-inline-size: 100%;
  box-sizing: border-box;
}
.form-calendar-input {
  width: 100%;
  text-overflow: ellipsis;
}
.form-calendar-menu {
  z-index: var(--form-calendar-layer, 80);
  max-inline-size: calc(100vw - 1rem);
  max-block-size: calc(100dvh - 1rem);
  overflow-y: auto;
  overscroll-behavior: contain;
}
@media (max-width: 767px) {
  .form-datepicker .dp__input {
    font-size: 16px;
    min-height: 44px;
  }
  .form-calendar-menu {
    --dp-menu-min-width: min(280px, calc(100vw - 2rem));
    position: fixed !important;
    top: calc(50dvh - var(--form-calendar-origin-top, 0px)) !important;
    left: calc(50vw - var(--form-calendar-origin-left, 0px)) !important;
    transform: translate(-50%, -50%) !important;
    width: min(360px, calc(100vw - 2rem));
    min-width: 0;
    max-height: calc(100dvh - 2rem);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .form-calendar-menu .dp__menu_content_wrapper {
    flex-direction: column;
    min-width: 0;
  }
  .form-calendar-menu :is(.dp__preset_ranges, .dp--preset-dates) {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    max-width: 100%;
    overflow: visible;
    border-right: 0;
    border-bottom: 1px solid var(--dp-border-color);
  }
  .form-calendar-menu :is(.dp__preset_range, .dp--preset-range) {
    width: auto;
    min-width: 44px;
    min-height: 44px;
    padding: 6px 8px;
  }
  .form-calendar-menu .dp__menu_inner {
    min-width: 0;
  }
}
</style>
