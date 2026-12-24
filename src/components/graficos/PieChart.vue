<script setup lang="ts">
import { useLowColorChart } from '@/composables/useLowColorChart'
import { computed } from 'vue'
import { usePreferredReducedMotion } from '@vueuse/core'
const reducedMotion = usePreferredReducedMotion()

import {
  ArcElement,
  Tooltip,
  Legend,
  Title,
  CategoryScale,
} from 'chart.js'
import { ChartJS } from './chartDefaults'
import { Pie } from 'vue-chartjs'

// Registrando componentes do ChartJS
ChartJS.register(ArcElement, Tooltip, Legend, Title, CategoryScale)

const props = defineProps<{
  data: any,
  options?: any
}>()
const { chartKey, displayData, displayOptions } = useLowColorChart(() => props.data, () => props.options, 'pie')
const motionOptions = computed(() => ({
  ...displayOptions.value,
  animation: reducedMotion.value === 'reduce' ? false : (props.options?.animation ?? { duration: 180 }),
}))
</script>

<template>
  <Pie :key="chartKey" :data="displayData" :options="motionOptions" />
</template>
