import { describe, expect, it } from 'vitest'
import {
  DEFAULT_THEME_CUSTOMIZATION,
  applyThemeVariables,
  contrastRatio,
  getThemePalette,
  normalizeThemeCustomization,
  readableForeground,
} from './themeCustomization'

describe('themeCustomization', () => {
  it('restaura cores invalidas para os valores seguros', () => {
    expect(normalizeThemeCustomization({ primariaLight: 'red' })).toEqual(
      DEFAULT_THEME_CUSTOMIZATION,
    )
  })

  it('mantém a preferência da borda dos badges e usa borda por padrão', () => {
    expect(normalizeThemeCustomization({ bordaBadgeCell: false }).bordaBadgeCell).toBe(false)
    expect(normalizeThemeCustomization({}).bordaBadgeCell).toBe(true)
  })

  it('gera paletas diferentes e completas para light e dark', () => {
    const light = getThemePalette(DEFAULT_THEME_CUSTOMIZATION, 'light')
    const dark = getThemePalette(DEFAULT_THEME_CUSTOMIZATION, 'dark')
    expect(light.background).toBe('#F8FAFC')
    expect(dark.background).toBe('#020617')
    expect(light.primary).not.toBe(dark.primary)
    expect(light.card).not.toBe(light.background)
  })

  it('seleciona texto com contraste WCAG para qualquer cor principal', () => {
    for (const color of [
      '#FFFFFF',
      '#000000',
      '#FACC15',
      '#2563EB',
      '#7C3AED',
      '#068E16',
      '#008000',
      '#777777',
      '#808080',
    ]) {
      expect(contrastRatio(color, readableForeground(color)), color).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('suaviza o texto no dark e preserva contraste nas superfícies e cores personalizadas', () => {
    const palette = getThemePalette(DEFAULT_THEME_CUSTOMIZATION, 'dark')
    expect(palette.foreground).toBe('#CDD2DA')
    for (const surface of [palette.background, palette.card, palette.popover, palette.secondary]) {
      expect(contrastRatio(surface, palette.foreground)).toBeGreaterThanOrEqual(4.5)
    }
    for (const color of ['#FFFFFF', '#000000', '#FACC15', '#2563EB', '#777777']) {
      const custom = getThemePalette(
        { primariaDark: color, sidebarDark: color, fundoDark: color },
        'dark',
      )
      expect(contrastRatio(color, custom.foreground)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(color, custom.primaryForeground)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(color, custom.sidebarForeground)).toBeGreaterThanOrEqual(4.5)
    }
    expect(getThemePalette(DEFAULT_THEME_CUSTOMIZATION, 'light').foreground).toBe('#0F172A')
  })
})

describe('Modo baixa cor', () => {
  it('mantém compatibilidade com aparências antigas e aceita apenas booleanos', () => {
    expect(normalizeThemeCustomization({}).baixaCor).toBe(false)
    expect(normalizeThemeCustomization({ baixaCor: true }).baixaCor).toBe(true)
    expect(normalizeThemeCustomization({ baixaCor: 'false' as any }).baixaCor).toBe(false)
  })
  it.each(['light', 'dark'] as const)(
    'neutraliza superfícies e conserva a primária no tema %s',
    (mode) => {
      const theme = {
        ...DEFAULT_THEME_CUSTOMIZATION,
        baixaCor: true,
        fundoLight: '#FAF5FF',
        fundoDark: '#17072A',
        primariaLight: '#7C3AED',
        primariaDark: '#A78BFA',
      }
      const palette = getThemePalette(theme, mode)
      for (const [key, value] of Object.entries(palette)) {
        if (['primary', 'primaryForeground'].includes(key)) continue
        expect(value.slice(1, 3), key).toBe(value.slice(3, 5))
        expect(value.slice(3, 5), key).toBe(value.slice(5, 7))
      }
      expect(palette.primary).toBe(mode === 'dark' ? theme.primariaDark : theme.primariaLight)
      expect(contrastRatio(palette.card, palette.foreground)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(palette.primary, palette.primaryForeground)).toBeGreaterThanOrEqual(4.5)
    },
  )
})

it('aplica baixa cor globalmente e restaura os tokens originais ao desativar', () => {
  const theme = { ...DEFAULT_THEME_CUSTOMIZATION, baixaCor: true, primariaDark: '#A78BFA' }
  applyThemeVariables(theme, 'dark')
  const root = document.documentElement
  expect(root.getAttribute('data-low-color')).toBe('true')
  expect(root.style.getPropertyValue('--primary')).not.toBe(
    root.style.getPropertyValue('--action-primary'),
  )
  expect(root.style.getPropertyValue('--background')).toMatch(/^0\.0 0\.0% /)
  applyThemeVariables({ ...theme, baixaCor: false }, 'dark')
  expect(root.hasAttribute('data-low-color')).toBe(false)
  expect(root.style.getPropertyValue('--primary')).toBe(
    root.style.getPropertyValue('--action-primary'),
  )
  applyThemeVariables(DEFAULT_THEME_CUSTOMIZATION, 'light')
})
