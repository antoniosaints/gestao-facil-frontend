// Estes dois recursos são opcionais: sua chave é uma ativação explícita.
// Os demais submenus preservam a configuração legada (chave presente = oculto).
export const OPT_IN_SUBMENU_KEYS = ['financeiro:caixinhas', 'financeiro:cartoes'] as const
const optIn = new Set<string>(OPT_IN_SUBMENU_KEYS)

export function isConfiguredSubmenuVisible(key: string, configuredKeys?: string[] | null) {
  const present = configuredKeys?.includes(key) === true
  return optIn.has(key) ? present : !present
}

export function setConfiguredSubmenuVisible(
  keys: string[] | null | undefined,
  key: string,
  visible: boolean,
) {
  const next = new Set(keys ?? [])
  if (optIn.has(key) ? visible : !visible) next.add(key)
  else next.delete(key)
  return [...next]
}

// A store entrega uma blacklist efetiva para todos os consumidores da navegação.
export function resolveHiddenSubmenuKeys(configuredKeys?: string[] | null) {
  const hidden = (configuredKeys ?? []).filter((key) => key.includes(':') && !optIn.has(key))
  return [
    ...new Set([
      ...hidden,
      ...OPT_IN_SUBMENU_KEYS.filter((key) => !isConfiguredSubmenuVisible(key, configuredKeys)),
    ]),
  ]
}
