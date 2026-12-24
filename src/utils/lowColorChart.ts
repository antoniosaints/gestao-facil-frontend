import { getThemePalette, relativeLuminance, type ThemeMode } from './themeCustomization'
import type { ThemeCustomization } from '@/types/schemas'

const lightShades = [30, 62, 44, 74, 52, 36, 67, 57]
const darkShades = [86, 55, 72, 43, 64, 80, 49, 60]
const dashStyles = [[], [7, 4], [2, 3], [9, 3, 2, 3]]
const pointStyles = ['circle', 'rect', 'triangle', 'rectRot']

/** Retorna uma cópia visual: valores, rótulos e dados originais continuam intactos. */
export function lowColorChartData(
  data: any,
  theme: ThemeCustomization,
  mode: ThemeMode,
  type: 'line' | 'bar' | 'pie',
) {
  if (!theme.baixaCor || !data?.datasets) return data
  const palette = getThemePalette(theme, mode)
  const shades = relativeLuminance(palette.background) > 0.4 ? lightShades : darkShades
  const color = (index: number, alpha = 1) => {
    const channel = Math.round(shades[index % shades.length]! * 2.55)
    return `rgba(${channel}, ${channel}, ${channel}, ${alpha})`
  }
  return {
    ...data,
    datasets: data.datasets.map((dataset: any, index: number) => {
      const seriesType = dataset.type || type
      const multipleColors = Array.isArray(dataset.backgroundColor) || seriesType === 'pie'
      const backgrounds = multipleColors
        ? Array.from({ length: dataset.data?.length || 0 }, (_, item) => color(item))
        : color(index, seriesType === 'line' ? 0.14 : 0.85)
      return {
        ...dataset,
        backgroundColor: backgrounds,
        borderColor: seriesType === 'pie' ? palette.card : color(index),
        hoverBackgroundColor: multipleColors ? backgrounds : color(index, 0.95),
        hoverBorderColor: seriesType === 'pie' ? palette.foreground : color(index),
        pointBackgroundColor: color(index),
        pointBorderColor: color(index),
        pointHoverBackgroundColor: color(index),
        pointHoverBorderColor: palette.card,
        ...(seriesType === 'line'
          ? {
              borderDash: dataset.borderDash ?? dashStyles[index % dashStyles.length],
              pointStyle: dataset.pointStyle ?? pointStyles[index % pointStyles.length],
            }
          : {}),
      }
    }),
  }
}

export function lowColorChartOptions(
  options: any,
  theme: ThemeCustomization,
  mode: ThemeMode,
  type?: 'line' | 'bar' | 'pie',
) {
  if (!theme.baixaCor) return options
  const palette = getThemePalette(theme, mode)
  const sourceScales =
    type === 'pie'
      ? options?.scales
      : options?.scales && Object.keys(options.scales).length
        ? { x: {}, ...options.scales }
        : { x: {}, y: {} }
  const scales =
    sourceScales &&
    Object.fromEntries(
      Object.entries(sourceScales).map(([key, value]) => {
        const scale = value as any
        return [
          key,
          {
            ...scale,
            ticks: { ...scale.ticks, color: palette.mutedForeground },
            grid: { ...scale.grid, color: palette.border },
            border: { ...scale.border, color: palette.border },
            title: { ...scale.title, color: palette.foreground },
          },
        ]
      }),
    )
  return {
    ...options,
    color: palette.foreground,
    ...(scales ? { scales } : {}),
    plugins:
      options?.plugins === false
        ? false
        : {
            ...options?.plugins,
            legend:
              options?.plugins?.legend === false
                ? false
                : {
                    ...options?.plugins?.legend,
                    labels: { ...options?.plugins?.legend?.labels, color: palette.foreground },
                  },
            title:
              options?.plugins?.title === false
                ? false
                : { ...options?.plugins?.title, color: palette.foreground },
            tooltip:
              options?.plugins?.tooltip === false
                ? false
                : {
                    ...options?.plugins?.tooltip,
                    backgroundColor: palette.popover,
                    titleColor: palette.foreground,
                    bodyColor: palette.foreground,
                    footerColor: palette.foreground,
                    borderColor: palette.border,
                    borderWidth: 1,
                  },
          },
  }
}
