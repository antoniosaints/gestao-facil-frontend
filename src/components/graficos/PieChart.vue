<script setup lang="ts">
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
const motionOptions = computed(() => ({
  ...props.options,
  animation: reducedMotion.value === 'reduce' ? false : (props.options?.animation ?? { duration: 180 }),
}))
</script>

<template>
  <Pie :data="data" :options="motionOptions" />
</template>
