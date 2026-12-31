<script setup lang="ts">
import { useLowColorChart } from '@/composables/useLowColorChart'
import { computed } from 'vue'
import type { Plugin } from 'chart.js'
import { usePreferredReducedMotion } from '@vueuse/core'
const reducedMotion = usePreferredReducedMotion()

import {
  Title,
  Tooltip,
  Legend,
  BarElement,
  LineElement,
  LineController,
  CategoryScale,
  PointElement,
  Filler,
  LinearScale
} from 'chart.js'
import { ChartJS } from './chartDefaults'
import { Bar } from 'vue-chartjs'

// Registrando componentes do ChartJS
ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, PointElement, LineElement, LineController, Filler)

const props = defineProps<{
  data: any,
  options?: any,
  plugins?: Plugin<'bar'>[]
  monetary?: boolean | string[]
}>()
const { chartKey, displayData, displayOptions } = useLowColorChart(() => props.data, () => props.options, 'bar', () => props.monetary ?? false)
const motionOptions = computed(() => ({
  ...displayOptions.value,
  animation: reducedMotion.value === 'reduce' ? false : (props.options?.animation ?? { duration: 180 }),
}))
</script>

<template>
  <Bar :key="chartKey" :data="displayData" :options="motionOptions" :plugins="plugins" />
</template>
