import { isBefore } from 'date-fns'
import type { RouteLocationNormalizedGeneric } from 'vue-router'
import { useToast } from 'vue-toastification'
import { hasPermission, canPerform } from '@/hooks/authorize'
import { pagePermission } from '@/permissions/pagePolicy'
import { ContaRepository } from '@/repositories/conta-repository'
import { useUiStore } from '@/stores/ui/uiStore'
import { isSupportActive } from '@/utils/supportSession'
import type { RestauranteCapability } from '@/repositories/restaurante-repository'
import type { OuriveCapability } from '@/repositories/ourive-repository'
import { isAppAvailable, safeAppReturnPath } from '@/utils/appAccess'

export const useControlRouter = async () => {
  try {
    const storeUi = useUiStore()
    await storeUi.getStatus()
    const { data } = await ContaRepository.status()
    return data.status === 'ATIVO'
  } catch (error) {
    return false
  }
}

type typed = RouteLocationNormalizedGeneric

export async function handleRouteGuard(to: typed, from: typed) {
  const storeUi = useUiStore()
  const toast = useToast()
  let home = { name: 'home' }
  const login = { name: 'login' }
  const assinatura = { name: 'assinatura-resumo' }
  const allowedRouteNames = ['login', 'assinatura-home', 'assinatura-resumo']
  const token = localStorage.getItem('gestao_facil:token')

  if (window.innerWidth < 768) {
    storeUi.openSidebar = false
  }

  // ----- Bloqueio do PDV PRO (modo quiosque) -----
  // Enquanto o terminal estiver bloqueado (flag por navegador), o operador não pode
  // sair da tela do PDV — nem burlando pela URL. A única saída é desbloquear no próprio
  // PDV, o que exige a senha do usuário logado. Aplicado antes até das rotas públicas
  // para não permitir fuga via /login ou /site.
  const pdvBloqueado = localStorage.getItem('gestao_facil:pdvBloqueado') === 'true'
  if (pdvBloqueado && token && to.name !== 'vendas-pdv') {
    toast.info('Terminal bloqueado. Desbloqueie no PDV para sair.')
    return { name: 'vendas-pdv' }
  }

  if (to.meta?.isPublic) return true

  if (!token) {
    toast.info('Necessário efetuar login para acessar essa rota!')
    return login
  }

  // Dados do ERP só são necessários depois que a rota privada e o token foram
  // confirmados. Isso evita /usuarios/whoami sem Authorization nas vitrines públicas.
  storeUi.loading = true
  try {
    await storeUi.getDataUsuario()
  } finally {
    storeUi.loading = false
  }

  if (!canPerform(storeUi.usuarioLogged, 'dashboard:visualizar')) home = { name: 'perfil-usuario' }

  if (to.path === '/login' && token) return home

  // ----- Modo CEO persistente -----
  // Ao entrar no /admin o root fica no modo CEO (inclusive apos recarregar a
  // pagina) ate navegar explicitamente de volta para o ERP a partir do admin.
  //
  // Durante uma sessao de suporte o bloco inteiro nao se aplica: o usuarioLogged
  // e o root do assinante (superAdmin false), o que faria o guard apagar o
  // ceo_mode do CEO e baguncar o retorno ao painel.
  const CEO_MODE_KEY = 'gestao_facil:ceo_mode'
  const isSuperAdmin = Boolean((storeUi.usuarioLogged as any)?.superAdmin)
  if (!isSupportActive()) {
    if (isSuperAdmin) {
      if (to.path.startsWith('/admin')) {
        localStorage.setItem(CEO_MODE_KEY, '1')
      } else if (localStorage.getItem(CEO_MODE_KEY) === '1') {
        if (from.path.startsWith('/admin')) {
          // Saida explicita (ex: clique em "Modo ERP" dentro do admin)
          localStorage.removeItem(CEO_MODE_KEY)
        } else if (!allowedRouteNames.includes(to.name as string)) {
          return { name: 'admin-home' }
        }
      }
    } else if (localStorage.getItem(CEO_MODE_KEY) === '1') {
      localStorage.removeItem(CEO_MODE_KEY)
    }
  }

  // A inadimplência suspende o ERP do assinante, mas não pode impedir o
  // superadmin de alcançar o modo CEO para administrar as contas. A exceção é
  // restrita às rotas /admin; ao sair para o ERP, o bloqueio continua valendo.
  const isCeoRoute = isSuperAdmin && to.path.startsWith('/admin')
  if (!isCeoRoute && !allowedRouteNames.includes(to.name as string)) {
    if (isBefore(new Date(storeUi.contaInfo.vencimento), new Date())) {
      toast.info('Sua conta está inativa, realize o pagamento para ativá-la.')
      return assinatura
    }
  }

  // O PWA principal sempre abre a rota inicial. Depois do login, um usuário
  // exclusivamente entregador deve cair direto na operação de entregas, inclusive
  // no iOS, que instala apenas o manifesto principal do domínio.
  const isExclusiveRestaurantDriver =
    storeUi.restaurantAccess.papeis.length === 1 &&
    storeUi.restaurantAccess.papeis[0] === 'ENTREGADOR'
  if (isExclusiveRestaurantDriver) {
    return { name: 'restaurante-entregador' }
  }

  const modulo = to.meta?.modulo
  const requiredModules = modulo ? [modulo].flat() : []
  if (requiredModules.some((code) => !isAppAvailable(String(code)))) return home

  const requiredAction = pagePermission(to.path, to.meta)
  if (requiredAction || to.meta?.permissao) {
    if (requiredAction ? !canPerform(storeUi.usuarioLogged, requiredAction) : !hasPermission(storeUi.usuarioLogged, Number(to.meta?.permissao))) {
      toast.info('Você não tem permissão para acessar essa rota!')
      return home
    }
  }

  if (requiredModules.length) {
    const recovery = { name: 'apps-acesso', query: { apps: requiredModules.join(','), retorno: safeAppReturnPath(to.fullPath || to.path) } }
    try {
      await storeUi.loadAppModules()
      if (!storeUi.appModulesLoaded) return recovery
      if (requiredModules.some((moduleCode) => !storeUi.hasActiveModule(String(moduleCode)))) {
        return recovery
      }
      // Atendimento também respeita a configuração de menu da conta. Sem isso,
      // a URL direta ainda carregaria a tela mesmo com o menu oculto.
      if (
        requiredModules.includes('atendimento') &&
        Array.isArray(storeUi.visibleMenuKeys) &&
        !storeUi.visibleMenuKeys.includes('atendimento')
      ) {
        toast.info('O app Atendimento está oculto no menu desta conta.')
        return { name: 'home' }
      }
    } catch (error) {
      toast.error('Não foi possível validar o acesso ao app adicional.')
      return recovery
    }
  }

  if (to.meta?.restauranteCapability) {
    await storeUi.loadRestaurantAccess()
    if (!storeUi.hasRestaurantCapability(to.meta.restauranteCapability as RestauranteCapability)) {
      toast.info('Seu papel no Restaurante não permite acessar esta tela.')
      return home
    }
  }

  if (to.meta?.ouriveCapability) {
    // Papéis do Ourive podem ser alterados por outro administrador enquanto o
    // usuário está logado. Forçar a leitura aqui evita negar a rota com o
    // estado de permissões mantido em memória antes da alteração.
    await storeUi.loadOuriveAccess(true)
    if (!storeUi.hasOuriveCapability(to.meta.ouriveCapability as OuriveCapability)) {
      toast.info('Seu papel no módulo Ourive não permite acessar esta tela.')
      return home
    }
  }

  return true
}
