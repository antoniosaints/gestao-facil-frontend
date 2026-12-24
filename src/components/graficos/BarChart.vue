<script setup lang="ts">
import { useLowColorChart } from '@/composables/useLowColorChart'
import { computed } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'
const reducedMotion = usePreferredReducedMotion()

import {
  Title,
  Tooltip,
  Legend,
  BarElement,
  LineElement,
  CategoryScale,
  PointElement,
  Filler,
  LinearScale
} from 'chart.js'
import { ChartJS } from './chartDefaults'
import { Bar } from 'vue-chartjs'

// Registrando componentes do ChartJS
ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, PointElement, LineElement, Filler)

const props = defineProps<{
  data: any,
  options?: any
}>()
const { chartKey, displayData, displayOptions } = useLowColorChart(() => props.data, () => props.options, 'bar')
const motionOptions = computed(() => ({
  ...displayOptions.value,
  animation: reducedMotion.value === 'reduce' ? false : (props.options?.animation ?? { duration: 180 }),
}))
</script>

<template>
  <Bar :key="chartKey" :data="displayData" :options="motionOptions" />
</template>
