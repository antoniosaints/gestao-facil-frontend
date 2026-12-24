const colors = require('tailwindcss/colors')
const plugin = require('tailwindcss/plugin')

const neutralFamilies = ['slate', 'gray', 'zinc', 'neutral', 'stone']
const accentFamilies = [
  'red',
  'orange',
  'amber',
  'yellow',
  'lime',
  'green',
  'emerald',
  'teal',
  'cyan',
  'sky',
  'blue',
  'indigo',
  'violet',
  'purple',
  'fuchsia',
  'pink',
  'rose',
]
const families = [...neutralFamilies, ...accentFamilies]
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
function monochrome(hex) {
  const linear = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const luminance = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
  const channel = Math.round(
    255 * (luminance <= 0.0031308 ? luminance * 12.92 : 1.055 * luminance ** (1 / 2.4) - 0.055),
  )
  return `${channel} ${channel} ${channel}`
}
const utilityColors = {}
const neutralVariables = {}
const actionVariables = {}
for (const family of families) {
  utilityColors[family] = {}
  for (const [shade, hex] of Object.entries(colors[family])) {
    const variable = `--ui-color-${family}-${shade}`
    utilityColors[family][shade] = `rgb(var(${variable}, ${rgb(hex).join(' ')}) / <alpha-value>)`
    neutralVariables[variable] = monochrome(hex)
    if (accentFamilies.includes(family))
      actionVariables[variable] = `var(--action-color-${shade}-rgb)`
  }
}
const textColors = { white: 'rgb(var(--ui-text-white, 255 255 255) / <alpha-value>)' }

const interactive =
  ':where(button, a, summary, [role="button"], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="tab"], [role="switch"], [role="checkbox"], input, select, textarea, [data-color-action])'
const coloredText = accentFamilies.map((family) => `[class*="text-${family}-"]`).join(', ')
const solidSemantic = ['primary', 'success', 'warning', 'danger', 'info', 'destructive']
  .map((name) => `[class~="bg-${name}"]`)
  .join(', ')
const lowColorPlugin = plugin(({ addBase }) => {
  addBase({
    [`html[data-low-color="true"] :where(${coloredText})`]: {
      color: 'hsl(var(--ui-emphasis-text, var(--foreground))) !important',
    },
    [`html[data-low-color="true"] :where(${solidSemantic})`]: {
      '--ui-text-white': 'var(--ui-primary-foreground-rgb)',
    },
    'html[data-low-color="true"]': {
      ...neutralVariables,
      '--success': 'var(--primary)',
      '--warning': 'var(--primary)',
      '--danger': 'var(--primary)',
      '--info': 'var(--primary)',
      '--destructive': 'var(--primary)',
      '--destructive-foreground': 'var(--primary-foreground)',
      '--ui-decoration-filter': 'grayscale(1)',
    },
    [`html[data-low-color="true"] ${interactive}`]: {
      ...actionVariables,
      '--primary': 'var(--action-primary)',
      '--primary-foreground': 'var(--action-primary-foreground)',
      '--success': 'var(--action-primary)',
      '--warning': 'var(--action-primary)',
      '--danger': 'var(--action-primary)',
      '--info': 'var(--action-primary)',
      '--destructive': 'var(--action-primary)',
      '--destructive-foreground': 'var(--action-primary-foreground)',
      '--ui-text-white': 'var(--action-primary-foreground-rgb)',
      '--ui-decoration-filter': 'none',
      '--ui-emphasis-text': 'var(--action-primary)',
      '--ui-primary-foreground-rgb': 'var(--action-primary-foreground-rgb)',
    },
  })
})
module.exports = { colors: utilityColors, textColors, plugin: lowColorPlugin }
