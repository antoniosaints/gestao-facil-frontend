import { computed } from 'vue'
import { usePreferredDark } from '@vueuse/core'
import { activeThemeCustomization, colorTheme } from '@/utils/theme'
import { lowColorChartData, lowColorChartOptions } from '@/utils/lowColorChart'
import { useMonetaryVisibility } from '@/utils/monetaryVisibility'
import { monetaryChartPrivacy } from '@/utils/monetaryChartPrivacy'

export function useLowColorChart(
  data: () => any,
  options: () => any,
  type: 'line' | 'bar' | 'pie',
  monetary: () => boolean | string[] = () => false,
) {
  const { hidden } = useMonetaryVisibility()
  const preferredDark = usePreferredDark()
  const mode = computed(() =>
    colorTheme.value === 'dark' || (colorTheme.value === 'auto' && preferredDark.value)
      ? 'dark'
      : 'light',
  )
  return {
    // Uma nova instância evita que o Chart.js retenha tracejados e pontos do modo anterior.
    chartKey: computed(() => `${activeThemeCustomization.value.baixaCor ? 'low-color' : 'standard'}-${hidden.value ? 'private' : 'visible'}`),
    displayData: computed(() =>
      lowColorChartData(data(), activeThemeCustomization.value, mode.value, type),
    ),
    displayOptions: computed(() =>
      monetaryChartPrivacy(lowColorChartOptions(options(), activeThemeCustomization.value, mode.value, type), monetary()),
    ),
  }
}
