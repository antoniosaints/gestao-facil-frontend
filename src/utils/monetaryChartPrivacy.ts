import { MASKED_MONEY, maskMonetaryText, useMonetaryVisibility } from './monetaryVisibility'

function maskLabel(value: any): any {
  if (Array.isArray(value)) return value.map(maskLabel)
  return typeof value === 'string' ? maskMonetaryText(value) : value
}

export function monetaryChartPrivacy(options: any = {}, monetary: boolean | string[] = false) {
  if (!useMonetaryVisibility().hidden.value) return options
  const moneyAxes = new Set(Array.isArray(monetary) ? monetary : monetary ? [options.indexAxis === 'y' ? 'x' : 'y'] : [])
  const scales = Object.fromEntries(Object.entries(options.scales || {}).map(([id, raw]: [string, any]) => {
    if (/R\$/.test(String(raw.title?.text))) moneyAxes.add(id)
    const callback = raw.ticks?.callback
    if (!callback && !moneyAxes.has(id)) return [id, raw]
    return [id, { ...raw, ticks: { ...raw.ticks, callback: function (this: any, ...args: any[]) {
      return moneyAxes.has(id) ? MASKED_MONEY : maskLabel(callback.apply(this, args))
    } } }]
  }))
  const tooltip = options.plugins?.tooltip || {}
  const callbacks: Record<string, any> = {}
  for (const [name, callback] of Object.entries(tooltip.callbacks || {})) {
    if (typeof callback !== 'function') continue
    callbacks[name] = function (this: any, ...args: any[]) {
      const result = callback.apply(this, args)
      return maskLabel(result)
    }
  }
  const originalLabel = callbacks.label
  if (monetary || moneyAxes.size) {
    callbacks.label = function (this: any, context: any) {
      if (monetary === true || moneyAxes.has(context.dataset?.yAxisID || 'y') || moneyAxes.has(context.dataset?.xAxisID || 'x')) {
        return `${context.dataset?.label || context.label || ''}: ${MASKED_MONEY}`
      }
      return originalLabel ? originalLabel.call(this, context) : `${context.dataset?.label || context.label || ''}: ${context.formattedValue}`
    }
  }
  return { ...options, scales, plugins: { ...options.plugins, tooltip: options.plugins?.tooltip === false ? false : { ...tooltip, callbacks } } }
}
