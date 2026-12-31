import type { Usuarios } from '@/types/schemas'
import { filterMenuPermissions } from '@/permissions/menuPolicy'
import { OPT_IN_SUBMENU_KEYS } from './submenuVisibility'
import { type Permissoes } from '@/stores/ui/uiStore'
import type { RestauranteCapability } from '@/repositories/restaurante-repository'
import type { OuriveCapability } from '@/repositories/ourive-repository'
import type { SidebarMenuType } from '@/types/sidebar'
import {
  ArrowRightLeft,
  Award,
  Bot,
  Box,
  Boxes,
  CalendarCheck,
  CalendarCheck2,
  CalendarClock,
  ChartPie,
  CircleDollarSign,
  ClipboardList,
  ConciergeBell,
  Cog,
  FileBox,
  FileCheck2,
  FileBarChart2,
  FileDigit,
  FilePenLineIcon,
  FolderTree,
  GitBranchPlus,
  HandCoins,
  Headset,
  KeyRound,
  Layers3,
  MapPinned,
  MessageCircle,
  Package,
  PackagePlus,
  ReceiptText,
  PiggyBank,
  CreditCard,
  Scale,
  ScanBarcode,
  ShoppingCart,
  Store,
  Tags,
  Target,
  TicketCheck,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  User,
  Users,
  UserStar,
  Wallet,
  WalletCards,
  Wrench,
  UtensilsCrossed,
  Gem,
  CookingPot,
  Printer,
  FileText,
} from 'lucide-vue-next'

export const ROOT_ALWAYS_VISIBLE_MENU_KEYS = ['configuracoes'] as const

export const MAIN_MENU_VISIBILITY_OPTIONS = [
  { key: 'dashboard', nome: 'Dashboard', descricao: 'Painel inicial do sistema.', icon: ChartPie },
  {
    key: 'metas',
    nome: 'Metas',
    descricao: 'Alvos comerciais, financeiros e de serviços.',
    icon: Target,
  },
  { key: 'vendas', nome: 'Vendas', descricao: 'Painel, vendas, PDV e caixas.', icon: HandCoins },
  {
    key: 'atendimento',
    nome: 'Atendimento',
    descricao: 'Central de atendimento e chat via WhatsApp.',
    icon: Headset,
  },
  {
    key: 'financeiro',
    nome: 'Financeiro',
    descricao: 'Lançamentos, contas e cobranças.',
    icon: CircleDollarSign,
  },
  { key: 'produtos', nome: 'Produtos', descricao: 'Cadastro e painel de produtos.', icon: Boxes },
  {
    key: 'servicos',
    nome: 'Serviços',
    descricao: 'Ordens de serviço e cadastro de serviços.',
    icon: Store,
  },
  { key: 'clientes', nome: 'Clientes', descricao: 'Clientes e fornecedores.', icon: Users },
  {
    key: 'assinaturas',
    nome: 'Contratos',
    descricao: 'Módulo adicional de contratos recorrentes.',
    icon: FilePenLineIcon,
  },
  {
    key: 'loja-virtual',
    nome: 'Loja Virtual',
    descricao: 'Módulo adicional de vitrine e pedidos online.',
    icon: Package,
  },
  {
    key: 'arena',
    nome: 'Arena',
    descricao: 'Módulo adicional de quadras, reservas, calendário e comandas.',
    icon: CalendarCheck,
  },
  {
    key: 'reservas',
    nome: 'Reservas',
    descricao: 'Agendamento público, recursos, pagamentos e automações.',
    icon: CalendarClock,
  },
  {
    key: 'restaurante',
    nome: 'Restaurante',
    descricao: 'Pedidos, salão, cozinha e delivery próprio.',
    icon: UtensilsCrossed,
  },
  {
    key: 'ourive',
    nome: 'Ourive',
    descricao: 'Ordens de joalheria, peças sob custódia, produção e comissões.',
    icon: Gem,
  },
  { key: 'api', nome: 'API', descricao: 'Tokens, permissões e documentação para integrações.', icon: KeyRound },
  {
    key: 'notas-fiscais',
    nome: 'Notas fiscais',
    descricao: 'Módulo adicional para emissão e configuração fiscal.',
    icon: FileCheck2,
  },
  {
    key: 'core-ia',
    nome: 'Core IA',
    descricao: 'Módulo adicional de inteligência artificial.',
    icon: Bot,
  },
  {
    key: 'whatsapp',
    nome: 'WhatsApp',
    descricao: 'Módulo adicional de instâncias e conexão.',
    icon: MessageCircle,
  },
  { key: 'usuarios', nome: 'Usuários', descricao: 'Administração de usuários.', icon: User },
  {
    key: 'configuracoes',
    nome: 'Configurações',
    descricao: 'Preferências da empresa e do sistema.',
    icon: Cog,
  },
  {
    key: 'changelog',
    nome: 'Atualizações',
    descricao: 'Histórico de novidades do sistema.',
    icon: ArrowRightLeft,
  },
  { key: 'perfil', nome: 'Perfil', descricao: 'Dados do usuario logado.', icon: UserStar },
  {
    key: 'loja',
    nome: 'App Store',
    descricao: 'Complementos disponíveis para a conta.',
    icon: PackagePlus,
  },
] as const

export type MainMenuVisibilityKey = (typeof MAIN_MENU_VISIBILITY_OPTIONS)[number]['key']

export const APP_MENU_MODULE_KEYS: Partial<Record<MainMenuVisibilityKey, string>> = {
  atendimento: 'atendimento',
  assinaturas: 'assinaturas',
  'loja-virtual': 'loja-virtual',
  arena: 'arena',
  reservas: 'reservas',
  restaurante: 'restaurante-delivery',
  ourive: 'ourives',
  api: 'api',
  'notas-fiscais': 'notas-fiscais',
  'core-ia': 'core-ia',
  whatsapp: 'whatsapp',
}

export function isMainMenuVisibilityOptionAvailable(
  menuKey: MainMenuVisibilityKey,
  appModules: Record<string, boolean> = {},
) {
  const moduleKey = APP_MENU_MODULE_KEYS[menuKey]
  return !moduleKey || Boolean(appModules[moduleKey])
}

export function getMainMenuVisibilityOptions(appModules: Record<string, boolean> = {}) {
  return MAIN_MENU_VISIBILITY_OPTIONS.filter((menu) =>
    isMainMenuVisibilityOptionAvailable(menu.key, appModules),
  )
}

// Submenus (filhos) que podem ser ocultados individualmente, agrupados pela key do menu pai.
// As keys usam o formato "pai:filho" (com ":") — o que as distingue das keys de menu de
// topo (sem ":"). Em `menusVisiveis`, keys de topo funcionam como whitelist (presente =
// visível) e keys de submenu como blacklist (presente = OCULTO), mantendo compatibilidade
// com contas antigas que só possuem keys de topo (todos os submenus visíveis por padrão).
export const MENU_SUBMENU_VISIBILITY_OPTIONS: Record<
  string,
  ReadonlyArray<{ key: string; nome: string }>
> = {
  vendas: [
    { key: 'vendas:painel', nome: 'Painel' },
    { key: 'vendas:lista', nome: 'Vendas' },
    { key: 'vendas:pdv', nome: 'PDV' },
    { key: 'vendas:caixas', nome: 'Caixas' },
  ],
  financeiro: [
    { key: 'financeiro:painel', nome: 'Painel' },
    { key: 'financeiro:lancamentos', nome: 'Lançamentos' },
    { key: 'financeiro:acompanhamento', nome: 'Acompanhamento' },
    { key: 'financeiro:contas-a-receber', nome: 'Contas a receber' },
    { key: 'financeiro:contas-a-pagar', nome: 'Contas a pagar' },
    { key: 'financeiro:contas', nome: 'Contas financeiras' },
    { key: 'financeiro:caixinhas', nome: 'Caixinhas' },
    { key: 'financeiro:cartoes', nome: 'Cartões de crédito' },
    { key: 'financeiro:assinaturas-a-pagar', nome: 'Assinaturas' },
    { key: 'financeiro:inadimplencia', nome: 'Inadimplência' },
    { key: 'financeiro:cobrancas', nome: 'Cobranças' },
    { key: 'financeiro:emprestimos', nome: 'Empréstimos' },
    { key: 'financeiro:demonstrativo', nome: 'Demonstrativo' },
    { key: 'financeiro:plano-de-contas', nome: 'Plano de contas' },
  ],
  produtos: [
    { key: 'produtos:painel', nome: 'Painel' },
    { key: 'produtos:lista', nome: 'Produtos' },
    { key: 'produtos:categorias', nome: 'Categorias' },
    { key: 'produtos:combos', nome: 'Combos' },
    { key: 'produtos:reposicao', nome: 'Reposição' },
    { key: 'produtos:movimentacoes', nome: 'Movimentações' },
  ],
  servicos: [
    { key: 'servicos:painel', nome: 'Painel' },
    { key: 'servicos:os', nome: 'Ordens de serviço' },
    { key: 'servicos:lista', nome: 'Serviços' },
  ],
  arena: [
    { key: 'arena:painel', nome: 'Painel' },
    { key: 'arena:calendario', nome: 'Calendário' },
    { key: 'arena:reservas', nome: 'Reservas' },
    { key: 'arena:quadras', nome: 'Quadras' },
    { key: 'arena:comandas', nome: 'Comandas' },
  ],
  reservas: [
    { key: 'reservas:painel', nome: 'Painel' },
    { key: 'reservas:lista', nome: 'Reservas' },
    { key: 'reservas:calendario', nome: 'Calendário' },
    { key: 'reservas:recursos', nome: 'Recursos e horários' },
    { key: 'reservas:configuracoes', nome: 'Configurações' },
  ],
  restaurante: [
    { key: 'restaurante:salao', nome: 'Salão' },
    { key: 'restaurante:comandas', nome: 'Comandas' },
    { key: 'restaurante:kds', nome: 'KDS' },
    { key: 'restaurante:impressao', nome: 'Impressão QZ' },
    { key: 'restaurante:cardapio', nome: 'Cardápio' },
    { key: 'restaurante:pedidos', nome: 'Pedidos' },
    { key: 'restaurante:caixas', nome: 'Caixas' },
    { key: 'restaurante:configuracoes', nome: 'Configurações' },
  ],
  ourive: [
    { key: 'ourive:painel', nome: 'Painel' },
    { key: 'ourive:ordens', nome: 'Ordens' },
    { key: 'ourive:producao', nome: 'Produção' },
    { key: 'ourive:pedidos-compra', nome: 'Pedidos de compra' },
    { key: 'ourive:sobras', nome: 'Sobras e quebras' },
    { key: 'ourive:financeiro', nome: 'Financeiro' },
    { key: 'ourive:equipe', nome: 'Equipe e papéis' },
    { key: 'ourive:relatorios', nome: 'Relatórios' },
    { key: 'ourive:configuracoes', nome: 'Configurações' },
  ],
  'notas-fiscais': [
    { key: 'notas-fiscais:painel', nome: 'Painel' },
    { key: 'notas-fiscais:nfse', nome: 'Notas de serviço' },
    { key: 'notas-fiscais:nfe', nome: 'NF-e' },
    { key: 'notas-fiscais:nfce', nome: 'NFC-e' },
    { key: 'notas-fiscais:relatorio', nome: 'Relatório' },
    { key: 'notas-fiscais:homologacao', nome: 'Testes de homologação' },
    { key: 'notas-fiscais:configuracoes', nome: 'Configurações' },
  ],
  assinaturas: [
    { key: 'assinaturas:painel', nome: 'Painel' },
    { key: 'assinaturas:lista', nome: 'Contratos' },
    { key: 'assinaturas:planos', nome: 'Planos' },
    { key: 'assinaturas:cobrancas', nome: 'Cobranças' },
    { key: 'assinaturas:comodatos', nome: 'Comodatos' },
  ],
  atendimento: [
    { key: 'atendimento:painel', nome: 'Painel' },
    { key: 'atendimento:chat', nome: 'Chat' },
    { key: 'atendimento:contatos', nome: 'Contatos' },
    { key: 'atendimento:agentes', nome: 'Agentes' },
    { key: 'atendimento:relatorios', nome: 'Relatórios' },
  ],
}

export const ALL_SUBMENU_VISIBILITY_KEYS = Object.values(MENU_SUBMENU_VISIBILITY_OPTIONS).flatMap(
  (submenus) => submenus.map((submenu) => submenu.key),
)

export function filterSidebarMenuByVisibility(
  menu: SidebarMenuType[],
  visibleMenuKeys: string[] | null | undefined,
  isRoot = false,
  hiddenSubmenuKeys: string[] | null | undefined = [...OPT_IN_SUBMENU_KEYS],
): SidebarMenuType[] {
  const hiddenSubmenus = new Set(hiddenSubmenuKeys ?? OPT_IN_SUBMENU_KEYS)

  const applyHiddenSubmenus = (item: SidebarMenuType): SidebarMenuType => {
    if (!item.children || hiddenSubmenus.size === 0) return item
    return {
      ...item,
      children: item.children.filter((child) => !child.key || !hiddenSubmenus.has(child.key)),
    }
  }

  if (!Array.isArray(visibleMenuKeys)) return menu.map(applyHiddenSubmenus)

  const visibleSet = new Set(visibleMenuKeys)
  const rootAlwaysVisible = new Set<string>(isRoot ? ROOT_ALWAYS_VISIBLE_MENU_KEYS : [])
  return menu
    .filter((item) => {
      if (item.divisor) return false
      if (!item.key) return true
      return visibleSet.has(item.key) || rootAlwaysVisible.has(item.key)
    })
    .map(applyHiddenSubmenus)
}

export const sidebarMenuOptions = (
  permissions: Permissoes,
  appModules: Record<string, boolean> = {},
  restaurantCapabilities: RestauranteCapability[] = [],
  ouriveCapabilities: OuriveCapability[] = [],
  user?: Usuarios,
): SidebarMenuType[] => {
  const allowed = (module: string, fallback: boolean) => permissions.modulos?.[module]?.visualizar ?? fallback
  const hasAssinaturasApp = Boolean(appModules.assinaturas)
  const hasCoreIaApp = Boolean(appModules['core-ia'])
  const hasWhatsappApp = Boolean(appModules.whatsapp)
  const hasAtendimentoApp = Boolean(appModules.atendimento)
  const hasLojaApp = Boolean(appModules['loja-virtual'])
  const hasArenaApp = Boolean(appModules.arena)
  const hasReservationsApp = Boolean(appModules.reservas)
  const hasRestauranteApp = Boolean(appModules['restaurante-delivery'])
  const hasNotasFiscaisApp = Boolean(appModules['notas-fiscais'])
  const hasOuriveApp = Boolean(appModules.ourives)
  const restaurantAccess = new Set(restaurantCapabilities)
  const hasRestaurantAccess = restaurantCapabilities.length > 0
  const ouriveAccess = new Set(ouriveCapabilities)
  const hasOuriveAccess = ouriveCapabilities.length > 0
  const hasCombosApp = Boolean(appModules.combos)
  const hasVisibleAppsSection =
    (allowed('integracoes', permissions.admin) && Boolean(appModules.api)) ||
    (allowed('assinaturas', permissions.financeiro.visualizar) && hasAssinaturasApp) ||
    (allowed('core_ia', permissions.vendas.visualizar) && hasCoreIaApp) ||
    (allowed('whatsapp', permissions.configuracoes.visualizar) && hasWhatsappApp) ||
    (allowed('atendimento', permissions.configuracoes.visualizar) && hasAtendimentoApp) ||
    (allowed('loja_virtual', permissions.produtos.visualizar) && hasLojaApp) ||
    (permissions.reservas.visualizar && hasReservationsApp) ||
    (hasRestauranteApp && hasRestaurantAccess) ||
    (hasOuriveApp && hasOuriveAccess) ||
    (permissions.relatorios.visualizar && hasNotasFiscaisApp)

  return filterMenuPermissions([
    {
      key: 'dashboard',
      nome: 'Dashboard',
      icone: ChartPie,
      color: 'orange',
      link: '/',
    },
    {
      key: 'atendimento',
      nome: 'Atendimento',
      icone: Headset,
      color: 'green',
      show: allowed('atendimento', permissions.configuracoes.visualizar) && hasAtendimentoApp,
      children: [
        {
          key: 'atendimento:painel',
          nome: 'Painel',
          link: '/atendimento/painel',
          icone: ChartPie,
          color: 'green',
        },
        {
          key: 'atendimento:chat',
          nome: 'Chat',
          link: '/atendimento',
          icone: MessageCircle,
          color: 'green',
        },
        {
          key: 'atendimento:contatos',
          nome: 'Contatos',
          link: '/atendimento/contatos',
          icone: Users,
          color: 'green',
        },
        {
          key: 'atendimento:agentes',
          nome: 'Agentes',
          link: '/atendimento/agentes',
          show: hasCoreIaApp,
          icone: Bot,
          color: 'green',
        },
        {
          key: 'atendimento:relatorios',
          nome: 'Relatórios',
          link: '/atendimento/relatorios',
          icone: FileDigit,
          color: 'green',
        },
      ],
    },
    {
      key: 'arena',
      nome: 'Arena',
      icone: CalendarCheck,
      show: permissions.vendas.visualizar && hasArenaApp,
      color: 'blue',
      children: [
        {
          key: 'arena:painel',
          nome: 'Painel',
          link: '/arena/painel',
          icone: ChartPie,
          color: 'blue',
        },
        {
          key: 'arena:calendario',
          nome: 'Calendário',
          link: '/arena/calendario',
          icone: CalendarCheck2,
          color: 'blue',
        },
        {
          key: 'arena:reservas',
          nome: 'Reservas',
          link: '/arena/reservas',
          icone: TicketCheck,
          color: 'blue',
        },
        {
          key: 'arena:quadras',
          nome: 'Quadras',
          link: '/arena/quadras',
          icone: MapPinned,
          color: 'blue',
        },
        {
          key: 'arena:comandas',
          nome: 'Comandas',
          link: '/arena/comandas',
          icone: ClipboardList,
          color: 'blue',
        },
      ],
    },
    {
      key: 'reservas',
      nome: 'Reservas',
      icone: CalendarClock,
      show: permissions.reservas.visualizar && hasReservationsApp,
      color: 'cyan',
      children: [
        {
          key: 'reservas:painel',
          nome: 'Painel',
          link: '/reservas/painel',
          icone: TicketCheck,
          color: 'cyan',
        },
        {
          key: 'reservas:lista',
          nome: 'Reservas',
          link: '/reservas/lista',
          icone: ClipboardList,
          color: 'cyan',
        },
        {
          key: 'reservas:calendario',
          nome: 'Calendário',
          link: '/reservas/calendario',
          icone: CalendarCheck2,
          color: 'cyan',
        },
        {
          key: 'reservas:recursos',
          nome: 'Recursos e horários',
          link: '/reservas/recursos',
          icone: Users,
          color: 'cyan',
        },
        {
          key: 'reservas:configuracoes',
          nome: 'Configurações',
          link: '/reservas/configuracoes',
          icone: Cog,
          color: 'cyan',
        },
      ],
    },
    {
      key: 'restaurante',
      nome: 'Restaurante',
      icone: UtensilsCrossed,
      show: hasRestauranteApp && hasRestaurantAccess,
      color: 'orange',
      children: [
        {
          key: 'restaurante:painel',
          nome: 'Painel',
          link: '/restaurante/painel',
          show: restaurantAccess.has('PEDIDOS_VISUALIZAR'),
          icone: ChartPie,
          color: 'orange',
        },
        {
          key: 'restaurante:salao',
          nome: 'Salão',
          link: '/restaurante/salao',
          show: restaurantAccess.has('SALAO_VISUALIZAR'),
          icone: ConciergeBell,
          color: 'orange',
        },
        {
          key: 'restaurante:comandas',
          nome: 'Comandas',
          link: '/restaurante/comandas',
          show: restaurantAccess.has('COMANDAS_OPERAR'),
          icone: ClipboardList,
          color: 'orange',
        },
        {
          key: 'restaurante:kds',
          nome: 'KDS',
          link: '/restaurante/kds',
          show: restaurantAccess.has('KDS_VISUALIZAR'),
          icone: CookingPot,
          color: 'orange',
        },
        {
          key: 'restaurante:cardapio',
          nome: 'Cardápio',
          link: '/restaurante/cardapio',
          show: restaurantAccess.has('CARDAPIO_CONFIGURAR'),
          icone: UtensilsCrossed,
          color: 'orange',
        },
        {
          key: 'restaurante:pedidos',
          nome: 'Pedidos',
          link: '/restaurante/pedidos',
          show: restaurantAccess.has('PEDIDOS_VISUALIZAR'),
          icone: ClipboardList,
          color: 'orange',
        },
        {
          key: 'restaurante:caixas',
          nome: 'Caixas',
          link: '/restaurante/caixas',
          show: restaurantAccess.has('PEDIDOS_VISUALIZAR'),
          icone: HandCoins,
          color: 'orange',
        },
        {
          key: 'restaurante:acompanhar-entregas',
          nome: 'Rastrear',
          link: '/restaurante/acompanhar-entregas',
          show: restaurantAccess.has('PEDIDOS_VISUALIZAR'),
          icone: MapPinned,
          color: 'orange',
        },
        {
          key: 'restaurante:fidelidade',
          nome: 'Promoções',
          link: '/restaurante/fidelidade',
          show: restaurantAccess.has('CONFIGURACOES_GERENCIAR'),
          icone: Award,
          color: 'orange',
        },
        {
          key: 'restaurante:impressao',
          nome: 'Impressão QZ',
          link: '/restaurante/impressao',
          show: restaurantAccess.has('IMPRESSAO_VISUALIZAR'),
          icone: Printer,
          color: 'orange',
        },
        {
          key: 'restaurante:configuracoes',
          nome: 'Configurações',
          link: '/restaurante/configuracoes',
          show: restaurantAccess.has('CONFIGURACOES_GERENCIAR'),
          icone: Cog,
          color: 'orange',
        },
      ],
    },
    {
      key: 'ourive',
      nome: 'Ourive',
      icone: Gem,
      show: hasOuriveApp && hasOuriveAccess,
      color: 'yellow',
      children: [
        {
          key: 'ourive:painel',
          nome: 'Painel',
          link: '/ourive',
          show: ouriveAccess.has('VISUALIZAR'),
          icone: ChartPie,
          color: 'yellow',
        },
        {
          key: 'ourive:ordens',
          nome: 'Ordens',
          link: '/ourive/ordens',
          show: ouriveAccess.has('VISUALIZAR'),
          icone: ClipboardList,
          color: 'yellow',
        },
        {
          key: 'ourive:producao',
          nome: 'Produção',
          link: '/ourive/producao',
          show: ouriveAccess.has('PRODUCAO'),
          icone: Wrench,
          color: 'yellow',
        },
        {
          key: 'ourive:pedidos-compra',
          nome: 'Pedidos de compra',
          link: '/ourive/pedidos-compra',
          show: ouriveAccess.has('PRODUCAO'),
          icone: ShoppingCart,
          color: 'yellow',
        },
        {
          key: 'ourive:sobras',
          nome: 'Sobras e quebras',
          link: '/ourive/sobras',
          show: ouriveAccess.has('PRODUCAO'),
          icone: Scale,
          color: 'yellow',
        },
        {
          key: 'ourive:financeiro',
          nome: 'Financeiro',
          link: '/ourive/financeiro',
          show: ouriveAccess.has('PAGAMENTOS'),
          icone: WalletCards,
          color: 'yellow',
        },
        {
          key: 'ourive:equipe',
          nome: 'Equipe e papéis',
          link: '/ourive/equipe',
          show: ouriveAccess.has('EQUIPE'),
          icone: Users,
          color: 'yellow',
        },

        {
          key: 'ourive:relatorios',
          nome: 'Relatórios',
          link: '/ourive/relatorios',
          show: ouriveAccess.has('RELATORIOS'),
          icone: ChartPie,
          color: 'yellow',
        },
        {
          key: 'ourive:configuracoes',
          nome: 'Configurações',
          link: '/ourive/configuracoes',
          show: ouriveAccess.has('CONFIGURAR'),
          icone: Cog,
          color: 'yellow',
        },
      ],
    },
    {
      key: 'metas',
      nome: 'Metas',
      icone: Target,
      color: 'yellow',
      link: '/metas',
    },
    {
      key: 'vendas',
      nome: 'Vendas',
      icone: Tags,
      color: 'green',
      show: permissions.vendas.visualizar,
      children: [
        {
          key: 'vendas:painel',
          nome: 'Painel',
          link: '/vendas/dashboard',
          show: permissions.vendas.painel,
          icone: ChartPie,
          color: 'green',
        },
        {
          key: 'vendas:lista',
          nome: 'Vendas',
          link: '/vendas',
          icone: Tags,
          color: 'green',
        },
        // `criar` (nível 2) e não `visualizar` (nível 1) para casar com o `permissao: 2`
        // da rota /vendas/pdv — senão o item apareceria para quem o roteador barra na entrada.
        {
          key: 'vendas:pdv',
          nome: 'PDV',
          link: '/vendas/pdv',
          show: permissions.vendas.criar,
          icone: ScanBarcode,
          color: 'green',
        },
        {
          key: 'vendas:caixas',
          nome: 'Caixas',
          link: '/vendas/caixas',
          show: permissions.vendas.visualizar,
          icone: HandCoins,
          color: 'green',
        },
      ],
    },
    {
      key: 'financeiro',
      nome: 'Financeiro',
      icone: CircleDollarSign,
      color: 'emerald',
      show: permissions.financeiro.visualizar,
      children: [
        {
          key: 'financeiro:painel',
          nome: 'Painel',
          link: '/financeiro/painel',
          show: permissions.financeiro.painel,
          icone: ChartPie,
          color: 'emerald',
        },
        {
          key: 'financeiro:lancamentos',
          nome: 'Lançamentos',
          link: '/financeiro/lancamentos',
          icone: CircleDollarSign,
          color: 'emerald',
        },
        {
          key: 'financeiro:acompanhamento',
          nome: 'Acompanhamento',
          link: '/financeiro/acompanhamento',
          icone: CalendarClock,
          color: 'emerald',
        },
        {
          key: 'financeiro:contas-a-receber',
          nome: 'Contas a receber',
          link: '/financeiro/contas-a-receber',
          icone: TrendingUp,
          color: 'emerald',
        },
        {
          key: 'financeiro:contas-a-pagar',
          nome: 'Contas a pagar',
          link: '/financeiro/contas-a-pagar',
          icone: TrendingDown,
          color: 'emerald',
        },
        { key: 'financeiro:caixinhas', nome: 'Caixinhas', link: '/financeiro/caixinhas', icone: PiggyBank, color: 'emerald' },
        { key: 'financeiro:cartoes', nome: 'Cartões de crédito', link: '/financeiro/cartoes', icone: CreditCard, color: 'emerald' },
        {
          key: 'financeiro:contas',
          nome: 'Contas financeiras',
          link: '/financeiro/contas',
          icone: Wallet,
          color: 'emerald',
        },
        {
          key: 'financeiro:assinaturas-a-pagar',
          nome: 'Assinaturas',
          link: '/financeiro/assinaturas-a-pagar',
          icone: ReceiptText,
          color: 'emerald',
        },
        {
          key: 'financeiro:inadimplencia',
          nome: 'Inadimplência',
          link: '/financeiro/inadimplencia',
          icone: TriangleAlert,
          color: 'emerald',
        },
        {
          key: 'financeiro:cobrancas',
          nome: 'Cobranças',
          link: '/financeiro/cobrancas',
          icone: HandCoins,
          show: permissions.admin,
          color: 'emerald',
        },
        {
          key: 'financeiro:emprestimos',
          nome: 'Empréstimos',
          link: '/financeiro/emprestimos',
          icone: WalletCards,
          color: 'emerald',
        },
        {
          key: 'financeiro:demonstrativo',
          nome: 'Demonstrativo',
          link: '/financeiro/demonstrativo',
          icone: Scale,
          color: 'emerald',
        },
        {
          key: 'financeiro:plano-de-contas',
          nome: 'Plano de contas',
          link: '/financeiro/categorias',
          icone: FolderTree,
          color: 'emerald',
        },
      ],
    },
    {
      key: 'produtos',
      nome: 'Produtos',
      icone: Box,
      color: 'blue',
      show: permissions.produtos.visualizar,
      children: [
        {
          key: 'produtos:painel',
          nome: 'Painel',
          link: '/produtos/dashboard',
          show: permissions.produtos.painel,
          icone: ChartPie,
          color: 'blue',
        },
        {
          key: 'produtos:lista',
          nome: 'Produtos',
          link: '/produtos',
          icone: Boxes,
          color: 'blue',
        },
        {
          key: 'produtos:categorias',
          nome: 'Categorias',
          link: '/produtos/categorias',
          icone: Tags,
          color: 'blue',
        },
        {
          key: 'produtos:combos',
          nome: 'Combos',
          link: '/produtos/combos',
          show: hasCombosApp,
          icone: Layers3,
          color: 'blue',
        },
        {
          key: 'produtos:reposicao',
          nome: 'Reposição',
          link: '/produtos/reposicao',
          icone: PackagePlus,
          color: 'blue',
        },
        {
          key: 'produtos:movimentacoes',
          nome: 'Movimentações',
          link: '/produtos/movimentacoes',
          icone: ArrowRightLeft,
          color: 'blue',
        },
      ],
    },
    {
      nome: 'Desenvolvimento',
      divisor: true,
      show: false,
    },
    {
      key: 'servicos',
      nome: 'Serviços',
      icone: FileBox,
      show: permissions.servicos.visualizar,
      color: 'yellow',
      children: [
        {
          key: 'servicos:painel',
          nome: 'Painel',
          show: permissions.admin,
          link: '/servicos/painel',
          color: 'yellow',
          icone: ChartPie,
        },
        {
          key: 'servicos:os',
          nome: 'Ordens de serviço',
          link: '/servicos/os',
          color: 'yellow',
          icone: FileDigit,
        },
        {
          key: 'servicos:lista',
          nome: 'Serviços',
          link: '/servicos',
          color: 'yellow',
          icone: Wrench,
        },
      ],
    },
    {
      key: 'notas-fiscais',
      nome: 'Notas Fiscais',
      icone: FileCheck2,
      show: permissions.relatorios.visualizar && hasNotasFiscaisApp,
      color: 'cyan',
      children: [
        {
          key: 'notas-fiscais:painel',
          nome: 'Painel',
          link: '/notas-fiscais/painel',
          icone: ChartPie,
          color: 'cyan',
        },
        {
          key: 'notas-fiscais:nfse',
          nome: 'Notas de serviço',
          link: '/notas-fiscais/nfs-e',
          icone: FileCheck2,
          color: 'cyan',
        },
        {
          key: 'notas-fiscais:nfe',
          nome: 'NF-e',
          link: '/notas-fiscais/nf-e',
          icone: FileText,
          color: 'cyan',
        },
        {
          key: 'notas-fiscais:nfce',
          nome: 'NFC-e',
          link: '/notas-fiscais/nfc-e',
          icone: ReceiptText,
          color: 'cyan',
        },
        {
          key: 'notas-fiscais:relatorio',
          nome: 'Relatório',
          link: '/notas-fiscais/relatorio',
          icone: FileBarChart2,
          color: 'cyan',
        },
        {
          key: 'notas-fiscais:homologacao',
          nome: 'Testes de homologação',
          link: '/notas-fiscais/homologacao',
          icone: FileCheck2,
          color: 'cyan',
          show: permissions.configuracoes.visualizar,
        },
        {
          key: 'notas-fiscais:configuracoes',
          nome: 'Configurações',
          link: '/notas-fiscais/configuracoes',
          icone: Cog,
          color: 'cyan',
          show: permissions.configuracoes.visualizar,
        },
      ],
    },
    {
      key: 'clientes',
      nome: 'Clientes',
      icone: UserStar,
      show: permissions.clientes.visualizar,
      color: 'violet',
      link: '/clientes',
    },
    {
      nome: 'Apps',
      divisor: true,
      show: hasVisibleAppsSection,
    },
    {
      key: 'api', nome: 'API', icone: KeyRound, color: 'blue',
      link: '/integracoes/api', show: allowed('integracoes', permissions.admin) && Boolean(appModules.api),
    },
    {
      key: 'assinaturas',
      nome: 'Contratos',
      icone: FileCheck2,
      color: 'violet',
      show: allowed('assinaturas', permissions.financeiro.visualizar) && hasAssinaturasApp,
      children: [
        {
          key: 'assinaturas:painel',
          nome: 'Painel',
          link: '/assinaturas/painel',
          icone: ChartPie,
          color: 'violet',
        },
        {
          key: 'assinaturas:lista',
          nome: 'Contratos',
          link: '/assinaturas/assinaturas',
          icone: FilePenLineIcon,
          color: 'violet',
        },
        {
          key: 'assinaturas:planos',
          nome: 'Planos',
          link: '/assinaturas/planos',
          icone: Layers3,
          color: 'violet',
        },
        {
          key: 'assinaturas:cobrancas',
          nome: 'Cobranças',
          link: '/assinaturas/cobrancas',
          icone: ReceiptText,
          color: 'violet',
        },
        {
          key: 'assinaturas:comodatos',
          nome: 'Comodatos',
          link: '/assinaturas/comodatos',
          icone: Package,
          color: 'violet',
        },
      ],
    },
    {
      key: 'core-ia',
      nome: 'Core IA',
      icone: Bot,
      show: allowed('core_ia', permissions.vendas.visualizar) && hasCoreIaApp,
      color: 'purple',
      link: '/chat/ia',
    },
    {
      key: 'whatsapp',
      nome: 'WhatsApp',
      icone: MessageCircle,
      show: allowed('whatsapp', permissions.configuracoes.visualizar) && hasWhatsappApp,
      color: 'green',
      link: '/whatsapp',
    },
    {
      key: 'loja-virtual',
      nome: 'Loja Virtual',
      icone: Store,
      show: allowed('loja_virtual', permissions.produtos.visualizar) && hasLojaApp,
      color: 'blue',
      link: '/loja-virtual',
    },
    {
      nome: 'Administração',
      divisor: true,
      show: permissions.admin,
    },
    {
      key: 'usuarios',
      nome: 'Usuários',
      icone: User,
      show: permissions.usuarios.visualizar,
      color: 'purple',
      link: '/administracao/usuarios',
    },
    {
      key: 'configuracoes',
      nome: 'Configurações',
      icone: Cog,
      show: permissions.configuracoes.visualizar,
      color: 'indigo',
      link: '/configuracoes',
    },
    {
      key: 'changelog',
      nome: 'Atualizações',
      color: 'blue',
      show: true,
      icone: GitBranchPlus,
      link: '/changelog',
    },
    {
      key: 'perfil',
      nome: 'Perfil',
      color: 'blue',
      icone: User,
      link: '/usuario/perfil',
    },
    {
      nome: 'Complementos',
      divisor: true,
      show: true,
    },
    {
      key: 'loja',
      nome: 'App Store',
      color: 'blue',
      icone: Store,
      link: '/loja',
    },
  ], user, appModules)
}
