<script setup lang="ts">
import { defineComponent, h, reactive, type PropType } from 'vue'
import { Printer } from 'lucide-vue-next'
import { Switch } from '../../src/components/ui/switch'
import { Checkbox } from '../../src/components/ui/checkbox'
import { Button, type ButtonVariants } from '../../src/components/ui/button'
import { AppTooltip, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../src/components/ui/tooltip'

type Checked = boolean | 'indeterminate'
type Mode = 'plain' | 'app' | 'base'
type Kind = 'switch' | 'checkbox' | 'button'
type Variant = NonNullable<ButtonVariants['variant']>
type Case = { id: string; kind: Kind; value?: Checked; disabled?: boolean; variant?: Variant; toggle?: boolean; nativeState?: boolean }
const modes: Mode[] = ['plain', 'app', 'base']
const variants: Variant[] = ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link']
const cases: Case[] = [
  ...[false, true].flatMap((disabled) => [false, true].map((value) => ({ id: `switch-${value}-${disabled}`, kind: 'switch' as const, value, disabled }))),
  ...[false, true].flatMap((disabled) => ([false, true, 'indeterminate'] as Checked[]).map((value) => ({ id: `checkbox-${value}-${disabled}`, kind: 'checkbox' as const, value, disabled }))),
  ...variants.map((variant) => ({ id: `button-${variant}`, kind: 'button' as const, variant })),
  ...(['default', 'destructive', 'outline'] as Variant[]).map((variant) => ({ id: `button-disabled-${variant}`, kind: 'button' as const, variant, disabled: true })),
  ...[false, true].map((value) => ({ id: `button-pressed-${value}`, kind: 'button' as const, value, toggle: true })),
  ...[false, true].map((value) => ({ id: `button-state-${value}`, kind: 'button' as const, value, toggle: true, nativeState: true })),
]
const values = reactive<Record<string, Checked>>(Object.fromEntries(cases.flatMap((control) => modes.map((mode) => [`${control.id}-${mode}`, control.value ?? false]))))
const counts = reactive<Record<string, number>>({})
function change(control: Case, mode: Mode, value?: Checked) {
  const key = `${control.id}-${mode}`
  counts[key] = (counts[key] || 0) + 1
  if (control.kind !== 'button') values[key] = value!
  else if (control.toggle) values[key] = !values[key]
}
function controlProps(control: Case, mode: Mode) {
  const value = values[`${control.id}-${mode}`]
  return { kind: control.kind, modelValue: value, disabled: control.disabled, variant: control.variant,
    pressed: control.toggle ? Boolean(value) : undefined,
    nativeState: control.nativeState ? (value ? 'active' : 'inactive') : undefined,
    label: `${control.id}-${mode}` }
}
const Probe = defineComponent({
  inheritAttrs: false,
  props: {
    kind: { type: String as PropType<Kind>, required: true },
    modelValue: { type: [Boolean, String] as PropType<Checked>, default: false },
    disabled: Boolean,
    variant: { type: String as PropType<Variant>, default: 'default' },
    pressed: { type: Boolean, default: undefined }, nativeState: String, label: String,
  },
  emits: ['update:modelValue', 'activate'],
  setup(props, { attrs, emit }) {
    return () => {
      const shared = { ...attrs, disabled: props.disabled, 'aria-label': props.label }
      if (props.kind === 'switch') return h(Switch, { ...shared, modelValue: props.modelValue === true, 'onUpdate:modelValue': (value) => emit('update:modelValue', value) })
      if (props.kind === 'checkbox') return h(Checkbox, { ...shared, modelValue: props.modelValue, 'onUpdate:modelValue': (value) => emit('update:modelValue', value) })
      return h(Button, { ...shared, variant: props.variant, size: 'icon', 'aria-pressed': props.pressed,
        'data-state': props.nativeState, class: props.nativeState ? 'tooltip-matrix-native' : undefined,
        onClick: () => emit('activate') }, { default: () => h(Printer, { 'aria-hidden': 'true' }) })
    }
  },
})
</script>

<template>
  <section class="operations-workspace space-y-3" aria-label="Comparação de estados dos controles">
    <h2 class="text-lg font-semibold">Cores e estados · comparação local</h2>
    <p class="text-xs text-muted-foreground">Mesmos componentes sem dica, com AppTooltip e com os primitives. Nenhuma gravação no sistema.</p>
    <div class="grid gap-3 lg:grid-cols-2">
      <article v-for="control in cases" :key="control.id" :data-probe-case="control.id" :data-probe-disabled="Boolean(control.disabled)" :data-probe-kind="control.kind" class="rounded-xl border bg-card p-3">
        <p class="mb-3 text-xs font-medium">{{ control.id }}</p>
        <div class="grid grid-cols-3 gap-2">
          <div v-for="mode in modes" :key="mode" :data-probe-mode="mode" :data-probe-count="counts[`${control.id}-${mode}`] || 0" class="flex flex-col items-center gap-2">
            <span class="text-xs text-muted-foreground">{{ mode === 'plain' ? 'Sem dica' : mode === 'app' ? 'AppTooltip' : 'Base' }}</span>
            <Probe v-if="mode === 'plain'" v-bind="controlProps(control, mode)" data-probe-control @update:model-value="change(control, mode, $event)" @activate="change(control, mode)" />
            <AppTooltip v-else-if="mode === 'app'" :text="`Informação: ${control.id}`" :disabled-trigger="control.disabled" data-probe-trigger>
              <Probe v-bind="controlProps(control, mode)" data-probe-control @update:model-value="change(control, mode, $event)" @activate="change(control, mode)" />
            </AppTooltip>
            <TooltipProvider v-else :delay-duration="0">
              <Tooltip>
                <TooltipTrigger as-child data-probe-trigger>
                  <Probe v-bind="controlProps(control, mode)" data-probe-control @update:model-value="change(control, mode, $event)" @activate="change(control, mode)" />
                </TooltipTrigger>
                <TooltipContent data-probe-tooltip>{{ `Informação: ${control.id}` }}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<style>
.tooltip-matrix-native[data-state='active'] { background-color: #059669; color: white; }
.tooltip-matrix-native[data-state='inactive'] { background-color: transparent; }
</style>
