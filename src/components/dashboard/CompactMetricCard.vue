<script setup lang="ts">
import { computed } from 'vue'
import { AppTooltip } from '@/components/ui/tooltip'
import { activeThemeCustomization } from '@/utils/theme'
import { maskMonetaryText, useMonetaryVisibility } from '@/utils/monetaryVisibility'

export interface MetricMiniChart {
  type: 'line' | 'bar'
  values: number[]
  labels: string[]
  description: string
  tone: 'blue' | 'green' | 'amber' | 'red' | 'purple'
  highlight?: number
}

const props = defineProps<{
  label: string
  value: string
  description: string
  loading?: boolean
  chart?: MetricMiniChart
  interactive?: boolean
  active?: boolean
}>()
defineEmits<{ select: [] }>()
const { hidden } = useMonetaryVisibility()
const displayValue = computed(() => maskMonetaryText(props.value))
const displayDescription = computed(() => maskMonetaryText(props.description))
const monetary = computed(() => /R\$/.test(props.value))
const font = computed(() =>
  activeThemeCustomization.value.fonte === 'Inter'
    ? 'Metric Inter'
    : activeThemeCustomization.value.fonte,
)
const chartValues = computed(
  () => props.chart?.values.filter((value) => Number.isFinite(value)) ?? [],
)
const max = computed(() => Math.max(1, ...chartValues.value))
const points = computed(() =>
  chartValues.value.map((value, index, values) => ({
    x: 3 + (index * 94) / Math.max(1, values.length - 1),
    y: 43 - (Math.max(0, value) * 38) / max.value,
  })),
)
const line = computed(() => points.value.map((point) => `${point.x},${point.y}`).join(' '))
const area = computed(() =>
  points.value.length
    ? `M ${points.value[0].x} 46 L ${points.value.map((point) => `${point.x} ${point.y}`).join(' L ')} L ${points.value.at(-1)!.x} 46 Z`
    : '',
)
const chartLabel = computed(() =>
  props.chart
    ? `${props.chart.description}. ${props.chart.labels.map((label, index) => `${label}: ${props.chart!.values[index]?.toLocaleString('pt-BR') ?? 'não informado'}`).join('; ')}`
    : '',
)
const tooltipText = computed(() => {
  if (props.loading) return undefined
  return [props.label, displayValue.value, displayDescription.value,
    hidden.value && monetary.value ? '' : chartLabel.value,
  ].filter(Boolean).join('\n')
})
const barWidth = computed(() => 100 / Math.max(1, chartValues.value.length))
</script>

<template>
  <AppTooltip :text="tooltipText">
    <component
      :is="interactive ? 'button' : 'div'"
      :type="interactive ? 'button' : undefined"
      class="compact-metric rounded-xl"
      :class="{ 'metric-interactive': interactive, 'metric-active': active }"
      :aria-pressed="interactive ? !!active : undefined"
      :disabled="interactive && loading ? true : undefined"
      :style="{ '--metric-font': font }"
      :aria-label="label"
      :aria-busy="loading"
      :tabindex="!interactive && !loading ? 0 : undefined"
      @click="interactive && $emit('select')"
    >
      <p class="metric-label">{{ label }}</p>
      <div class="metric-body">
        <div class="metric-copy">
          <template v-if="loading">
            <div class="metric-skeleton metric-skeleton-value rounded-sm" aria-hidden="true" />
            <div class="metric-skeleton metric-skeleton-caption rounded-sm" aria-hidden="true" />
            <span class="sr-only">Carregando {{ label.toLowerCase() }}</span>
          </template>
          <template v-else>
            <p class="metric-value" :class="{ 'is-long': displayValue.length > 8 }">
              {{ displayValue }}
            </p>
            <p class="metric-description">{{ displayDescription }}</p>
          </template>
        </div>
        <svg
          v-if="!loading && chart && chartValues.length > 1 && value.length < 16 && !(hidden && monetary)"
          viewBox="0 0 100 48"
          class="metric-chart"
          :class="`metric-chart-${chart.tone}`"
          role="img"
          :aria-label="chartLabel"
        >
          <template v-if="chart.type === 'line'">
            <path :d="area" fill="currentColor" opacity="0.08" />
            <polyline
              :points="line"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <circle
              v-if="points.length"
              :cx="points.at(-1)!.x"
              :cy="points.at(-1)!.y"
              r="3.2"
              fill="currentColor"
              stroke="hsl(var(--card))"
              stroke-width="1.5"
            />
          </template>
          <template v-else>
            <g v-for="(value, index) in chartValues" :key="index">
              <rect
                :x="index * barWidth + 1.5"
                y="3"
                :width="barWidth - 3"
                height="42"
                rx="2"
                fill="hsl(var(--muted))"
                opacity="0.55"
              />
              <rect
                :x="index * barWidth + 1.5"
                :y="45 - (Math.max(0, value) * 42) / max"
                :width="barWidth - 3"
                :height="(Math.max(0, value) * 42) / max"
                rx="2"
                :fill="
                  chart.highlight == null || chart.highlight === index
                    ? 'currentColor'
                    : 'hsl(var(--muted-foreground))'
                "
                :opacity="chart.highlight == null || chart.highlight === index ? 0.85 : 0.2"
              />
            </g>
          </template>
        </svg>
      </div>
    </component>
  </AppTooltip>
</template>

<style scoped>
@font-face {
  font-family: 'Metric Inter';
  src: url('/fonts/Inter/Inter_24pt-Regular.ttf') format('truetype');
  font-style: normal;
  font-weight: 400 500;
  font-display: swap;
}
@font-face {
  font-family: 'Metric Inter';
  src: url('/fonts/Inter/Inter_18pt-Bold.ttf') format('truetype');
  font-style: normal;
  font-weight: 600 900;
  font-display: swap;
}
.compact-metric,
.compact-metric :deep(*) {
  font-family: var(--metric-font, var(--app-font)), sans-serif;
}
.compact-metric {
  container-type: inline-size;
  height: 84px;
  min-width: 0;
  padding: 9px 12px;
  border: 1px solid hsl(var(--border) / 0.75);
  background: hsl(var(--card));
  color: hsl(var(--foreground));
  text-align: left;
}
.metric-interactive {
  cursor: pointer;
  transition:
    border-color 120ms ease,
    background-color 120ms ease;
}
.metric-interactive:hover,
.metric-active {
  border-color: hsl(var(--primary) / 0.6);
}
.metric-active {
  background: hsl(var(--primary) / 0.06);
}
.compact-metric:focus-visible {
  outline: 2px solid hsl(var(--ring));
  outline-offset: 2px;
}
.metric-interactive:disabled {
  cursor: wait;
}
.metric-label {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 12px;
  font-weight: 500;
  line-height: 17px;
  color: hsl(var(--muted-foreground));
}
.metric-body {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 7px;
}
.metric-copy {
  min-width: 0;
  flex: 1;
}
.metric-value {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 26px;
  font-weight: 700;
  line-height: 29px;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}
.metric-value.is-long {
  font-size: 22px;
}
.metric-body:has(.is-long) .metric-chart {
  width: 64px;
  flex-basis: 64px;
}
.metric-description {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 11px;
  font-weight: 400;
  line-height: 17px;
  color: hsl(var(--muted-foreground));
}
.metric-chart {
  width: 87px;
  height: 43px;
  flex: 0 0 87px;
  margin-right: -2px;
}
.metric-chart-blue {
  color: rgb(var(--ui-color-sky-500-rgb, 14 165 233));
}
.metric-chart-green {
  color: rgb(var(--ui-color-teal-500-rgb, 20 184 166));
}
.metric-chart-amber {
  color: rgb(var(--ui-color-amber-500-rgb, 245 158 11));
}
.metric-chart-red {
  color: rgb(var(--ui-color-rose-500-rgb, 244 63 94));
}
.metric-chart-purple {
  color: rgb(var(--ui-color-violet-500-rgb, 139 92 246));
}
.metric-skeleton {
  background: hsl(var(--muted));
}
.metric-skeleton-value {
  width: 70px;
  height: 23px;
  margin: 3px 0;
}
.metric-skeleton-caption {
  width: 110px;
  max-width: 90%;
  height: 10px;
  margin-top: 4px;
}
:global(html[data-low-color='true']) .metric-chart {
  color: hsl(var(--muted-foreground));
}
@container (max-width: 205px) {
  .metric-chart {
    width: 58px;
    flex-basis: 58px;
  }
  .metric-body:has(.is-long) .metric-chart {
    display: none;
  }
}
</style>
