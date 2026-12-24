import type { ThemeCustomization } from '@/types/schemas'

export type ThemeMode = 'light' | 'dark'

export const DEFAULT_THEME_CUSTOMIZATION: ThemeCustomization = {
  primariaLight: '#2563EB',
  primariaDark: '#1D4ED8',
  sidebarLight: '#1D4ED8',
  sidebarDark: '#172554',
  fundoLight: '#F8FAFC',
  fundoDark: '#020617',
  radius: '0.5rem',
  fonte: 'Inter',
  tamanhoFonte: '100%',
  bordaBadgeCell: true,
  baixaCor: false,
}

// Fontes instaladas no sistema (declaradas via @font-face em main.css).
export const FONT_OPTIONS = [
  { value: 'Inter', label: 'Inter' },
  { value: 'Roboto', label: 'Roboto' },
  { value: 'Poppins', label: 'Poppins' },
  { value: 'Montserrat', label: 'Montserrat' },
  { value: 'Sora', label: 'Sora' },
] as const

// Opções de arredondamento dos cartões (aplicado à variável --radius).
export const RADIUS_OPTIONS = [
  { value: '0rem', label: 'Reto' },
  { value: '0.375rem', label: 'Leve' },
  { value: '0.5rem', label: 'Padrão' },
  { value: '0.75rem', label: 'Médio' },
  { value: '1rem', label: 'Arredondado' },
  { value: '1.5rem', label: 'Bem arredondado' },
] as const

// A escala é aplicada na raiz da aplicação; como a interface usa rem, textos,
// controles e espaçamentos acompanham a escolha sem precisar de zoom do navegador.
export const FONT_SIZE_OPTIONS = [
  { value: '100%', label: 'Padrão', description: 'Tamanho atual do sistema.' },
  { value: '112.5%', label: 'Grande', description: 'Aumenta a leitura em 12,5%.' },
  { value: '125%', label: 'Muito grande', description: 'Aumenta a leitura em 25%.' },
  { value: '137.5%', label: 'Extra grande', description: 'Aumenta a leitura em 37,5%.' },
] as const

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/
const FONT_VALUES = FONT_OPTIONS.map((option) => option.value) as readonly string[]
const RADIUS_VALUES = RADIUS_OPTIONS.map((option) => option.value) as readonly string[]
const FONT_SIZE_VALUES = FONT_SIZE_OPTIONS.map((option) => option.value) as readonly string[]

function normalizeHex(value: unknown, fallback: string) {
  return typeof value === 'string' && HEX_COLOR.test(value) ? value.toUpperCase() : fallback
}

function normalizeFromList(value: unknown, allowed: readonly string[], fallback: string) {
  return typeof value === 'string' && allowed.includes(value) ? value : fallback
}

function normalizeBoolean(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}

export function normalizeThemeCustomization(
  value?: Partial<ThemeCustomization> | null,
): ThemeCustomization {
  return {
    primariaLight: normalizeHex(value?.primariaLight, DEFAULT_THEME_CUSTOMIZATION.primariaLight),
    primariaDark: normalizeHex(value?.primariaDark, DEFAULT_THEME_CUSTOMIZATION.primariaDark),
    sidebarLight: normalizeHex(value?.sidebarLight, DEFAULT_THEME_CUSTOMIZATION.sidebarLight),
    sidebarDark: normalizeHex(value?.sidebarDark, DEFAULT_THEME_CUSTOMIZATION.sidebarDark),
    fundoLight: normalizeHex(value?.fundoLight, DEFAULT_THEME_CUSTOMIZATION.fundoLight),
    fundoDark: normalizeHex(value?.fundoDark, DEFAULT_THEME_CUSTOMIZATION.fundoDark),
    radius: normalizeFromList(value?.radius, RADIUS_VALUES, DEFAULT_THEME_CUSTOMIZATION.radius),
    fonte: normalizeFromList(value?.fonte, FONT_VALUES, DEFAULT_THEME_CUSTOMIZATION.fonte),
    tamanhoFonte: normalizeFromList(
      value?.tamanhoFonte,
      FONT_SIZE_VALUES,
      DEFAULT_THEME_CUSTOMIZATION.tamanhoFonte,
    ),
    baixaCor: normalizeBoolean(value?.baixaCor, DEFAULT_THEME_CUSTOMIZATION.baixaCor),
    bordaBadgeCell: normalizeBoolean(
      value?.bordaBadgeCell,
      DEFAULT_THEME_CUSTOMIZATION.bordaBadgeCell,
    ),
  }
}

function hexToRgb(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16)
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  }
}

function rgbToHex({ r, g, b }: { r: number; g: number; b: number }) {
  const channel = (value: number) =>
    Math.round(Math.min(255, Math.max(0, value)))
      .toString(16)
      .padStart(2, '0')
  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase()
}

export function mixHex(base: string, overlay: string, overlayWeight: number) {
  const a = hexToRgb(base)
  const b = hexToRgb(overlay)
  const weight = Math.min(1, Math.max(0, overlayWeight))
  return rgbToHex({
    r: a.r + (b.r - a.r) * weight,
    g: a.g + (b.g - a.g) * weight,
    b: a.b + (b.b - a.b) * weight,
  })
}

function linearChannel(value: number) {
  const channel = value / 255
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance(hex: string) {
  const { r, g, b } = hexToRgb(hex)
  return 0.2126 * linearChannel(r) + 0.7152 * linearChannel(g) + 0.0722 * linearChannel(b)
}

/** Cinza com a mesma luminância, preservando o contraste das cores originais. */
export function monochromeHex(hex: string) {
  const luminance = relativeLuminance(hex)
  const channel =
    255 * (luminance <= 0.0031308 ? luminance * 12.92 : 1.055 * luminance ** (1 / 2.4) - 0.055)
  return rgbToHex({ r: channel, g: channel, b: channel })
}

export function contrastRatio(background: string, foreground: string) {
  const first = relativeLuminance(background)
  const second = relativeLuminance(foreground)
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}

export function readableForeground(background: string, light = '#F8FAFC') {
  const dark = '#0F172A'
  const foreground =
    contrastRatio(background, light) >= contrastRatio(background, dark) ? light : dark
  if (contrastRatio(background, foreground) >= 4.5) return foreground

  if (contrastRatio(background, '#F8FAFC') >= 4.5) return '#F8FAFC'

  // Tons intermediários podem reprovar com os dois tons suavizados do tema.
  // Preto/branco puros garantem contraste AA também para os textos pequenos.
  return contrastRatio(background, '#FFFFFF') >= contrastRatio(background, '#000000')
    ? '#FFFFFF'
    : '#000000'
}

export function hexToHslValue(hex: string) {
  const { r, g, b } = hexToRgb(hex)
  const red = r / 255
  const green = g / 255
  const blue = b / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  let hue = 0

  if (delta) {
    if (max === red) hue = ((green - blue) / delta) % 6
    else if (max === green) hue = (blue - red) / delta + 2
    else hue = (red - green) / delta + 4
    hue *= 60
    if (hue < 0) hue += 360
  }

  const lightness = (max + min) / 2
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1))
  return `${hue.toFixed(1)} ${(saturation * 100).toFixed(1)}% ${(lightness * 100).toFixed(1)}%`
}

export function getThemePalette(
  themeValue: Partial<ThemeCustomization> | null | undefined,
  mode: ThemeMode,
) {
  const theme = normalizeThemeCustomization(themeValue)
  const primary = mode === 'dark' ? theme.primariaDark : theme.primariaLight
  const themedSidebar = mode === 'dark' ? theme.sidebarDark : theme.sidebarLight
  const themedBackground = mode === 'dark' ? theme.fundoDark : theme.fundoLight
  const background = theme.baixaCor ? monochromeHex(themedBackground) : themedBackground
  const neutral = (color: string) => (theme.baixaCor ? monochromeHex(color) : color)
  const sidebar = theme.baixaCor
    ? mixHex(background, mode === 'dark' ? '#FFFFFF' : '#000000', 0.075)
    : themedSidebar
  const surfaceForeground = neutral(readableForeground(background))
  const foreground = neutral(
    readableForeground(background, mode === 'dark' ? '#CDD2DA' : '#F8FAFC'),
  )
  const primaryForeground = readableForeground(primary, mode === 'dark' ? '#E2E5EA' : '#F8FAFC')
  const sidebarForeground = neutral(
    readableForeground(sidebar, mode === 'dark' ? '#CDD2DA' : '#F8FAFC'),
  )

  return {
    background,
    body: mixHex(background, surfaceForeground, mode === 'dark' ? 0.035 : 0.065),
    foreground,
    card: mixHex(background, surfaceForeground, mode === 'dark' ? 0.075 : 0.012),
    popover: mixHex(background, surfaceForeground, mode === 'dark' ? 0.055 : 0),
    primary,
    primaryForeground,
    sidebar,
    sidebarForeground,
    secondary: mixHex(background, surfaceForeground, mode === 'dark' ? 0.13 : 0.1),
    muted: mixHex(background, surfaceForeground, mode === 'dark' ? 0.14 : 0.1),
    mutedForeground: mixHex(background, surfaceForeground, 0.62),
    accent: mixHex(
      background,
      theme.baixaCor ? surfaceForeground : primary,
      mode === 'dark' ? 0.2 : 0.09,
    ),
    border: mixHex(background, surfaceForeground, mode === 'dark' ? 0.2 : 0.15),
    input: mixHex(background, surfaceForeground, mode === 'dark' ? 0.24 : 0.18),
  }
}

export function applyThemeVariables(
  theme: Partial<ThemeCustomization> | null | undefined,
  mode: ThemeMode,
) {
  if (typeof document === 'undefined') return getThemePalette(theme, mode)
  const normalized = normalizeThemeCustomization(theme)
  const palette = getThemePalette(normalized, mode)
  const neutralPrimary = palette.mutedForeground
  const neutralPrimaryForeground = normalized.baixaCor
    ? monochromeHex(readableForeground(neutralPrimary))
    : readableForeground(neutralPrimary)
  const root = document.documentElement
  const variables: Record<string, string> = {
    '--background': palette.background,
    '--body': palette.body,
    '--foreground': palette.foreground,
    '--card': palette.card,
    '--card-foreground': palette.foreground,
    '--popover': palette.popover,
    '--popover-foreground': palette.foreground,
    '--primary': normalized.baixaCor ? neutralPrimary : palette.primary,
    '--primary-foreground': normalized.baixaCor
      ? neutralPrimaryForeground
      : palette.primaryForeground,
    '--sidebar': palette.sidebar,
    '--sidebar-foreground': palette.sidebarForeground,
    '--secondary': palette.secondary,
    '--secondary-foreground': palette.foreground,
    '--muted': palette.muted,
    '--muted-foreground': palette.mutedForeground,
    '--accent': palette.accent,
    '--accent-foreground': palette.foreground,
    '--border': palette.border,
    '--input': palette.input,
    '--ring': palette.primary,
  }

  for (const [property, hex] of Object.entries(variables)) {
    root.style.setProperty(property, hexToHslValue(hex))
  }

  // A paleta real permanece disponível apenas nos elementos interativos.
  root.toggleAttribute('data-low-color', normalized.baixaCor)
  if (normalized.baixaCor) root.setAttribute('data-low-color', 'true')
  root.style.setProperty(
    '--ui-primary-foreground-rgb',
    Object.values(
      hexToRgb(normalized.baixaCor ? neutralPrimaryForeground : palette.primaryForeground),
    ).join(' '),
  )
  root.style.setProperty('--action-primary', hexToHslValue(palette.primary))
  root.style.setProperty('--action-primary-foreground', hexToHslValue(palette.primaryForeground))
  root.style.setProperty(
    '--action-primary-foreground-rgb',
    Object.values(hexToRgb(palette.primaryForeground)).join(' '),
  )
  root.style.setProperty(
    '--low-color-foreground-rgb',
    Object.values(hexToRgb(palette.foreground)).join(' '),
  )
  for (const [shade, weight] of Object.entries({
    50: 0.95,
    100: 0.9,
    200: 0.8,
    300: 0.65,
    400: 0.35,
    500: 0,
    600: -0.12,
    700: -0.25,
    800: -0.4,
    900: -0.55,
    950: -0.7,
  })) {
    const color = mixHex(palette.primary, weight >= 0 ? '#FFFFFF' : '#000000', Math.abs(weight))
    root.style.setProperty(`--action-color-${shade}-rgb`, Object.values(hexToRgb(color)).join(' '))
  }
  root.style.setProperty('--radius', normalized.radius)
  root.style.setProperty('--app-font', normalized.fonte)
  root.style.setProperty('font-size', normalized.tamanhoFonte)

  return palette
}
