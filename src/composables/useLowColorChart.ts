import { computed } from 'vue'
import { usePreferredDark } from '@vueuse/core'
import { activeThemeCustomization, colorTheme } from '@/utils/theme'
import { lowColorChartData, lowColorChartOptions } from '@/utils/lowColorChart'

export function useLowColorChart(
  data: () => any,
  options: () => any,
  type: 'line' | 'bar' | 'pie',
) {
  const preferredDark = usePreferredDark()
  const mode = computed(() =>
    colorTheme.value === 'dark' || (colorTheme.value === 'auto' && preferredDark.value)
      ? 'dark'
      : 'light',
  )
  return {
    // Uma nova instância evita que o Chart.js retenha tracejados e pontos do modo anterior.
    chartKey: computed(() => (activeThemeCustomization.value.baixaCor ? 'low-color' : 'standard')),
    displayData: computed(() =>
      lowColorChartData(data(), activeThemeCustomization.value, mode.value, type),
    ),
    displayOptions: computed(() =>
      lowColorChartOptions(options(), activeThemeCustomization.value, mode.value, type),
    ),
  }
}
