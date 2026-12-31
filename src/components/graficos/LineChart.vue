<script setup lang="ts">
import { useLowColorChart } from '@/composables/useLowColorChart'
import { computed } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'
const reducedMotion = usePreferredReducedMotion()

import {
  Title,
  Tooltip,
  Legend,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Filler
} from 'chart.js'
import { ChartJS } from './chartDefaults'
import { Line } from 'vue-chartjs'

// Registrando componentes do ChartJS
ChartJS.register(Title, Tooltip, Legend, LineElement, PointElement, CategoryScale, LinearScale, Filler)

const props = defineProps<{
  data: any,
  options?: any,
  monetary?: boolean | string[]
}>()
const { chartKey, displayData, displayOptions } = useLowColorChart(() => props.data, () => props.options, 'line', () => props.monetary ?? false)
const motionOptions = computed(() => ({
  ...displayOptions.value,
  animation: reducedMotion.value === 'reduce' ? false : (props.options?.animation ?? { duration: 180 }),
}))
</script>

<template>
  <Line :key="chartKey" :data="displayData" :options="motionOptions" />
</template>
