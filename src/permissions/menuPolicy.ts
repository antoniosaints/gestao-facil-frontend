import type { SidebarMenuType } from '@/types/sidebar'
import type { Usuarios } from '@/types/schemas'
import { canPerform } from '@/hooks/authorize'
import { pagePermission } from './pagePolicy'
import catalog from './catalog.json'
import { isAppAvailable } from '@/utils/appAccess'

export function filterMenuPermissions(items: SidebarMenuType[], user?: Usuarios, apps: Record<string, boolean> = {}): SidebarMenuType[] {
  if (!Array.isArray(user?.permissoesEfetivas)) return items
  return items.map(item => {
    const children = item.children ? filterMenuPermissions(item.children, user, apps).filter(child => child.show !== false) : undefined
    const permission = item.link ? pagePermission(item.link) : null
    const app = permission ? catalog.find(module => module.codigo === permission.split(':')[0])?.appCodigo : null
    const available = !app || Boolean(apps[app] && isAppAvailable(app))
    const allowed = !permission || canPerform(user, permission)
    const show = item.children ? Boolean(children?.length) : permission ? available && allowed && (item.show !== false || Boolean(user?.perfilPersonalizado)) : item.show
    return { ...item, ...(children ? { children } : {}), show }
  })
}
