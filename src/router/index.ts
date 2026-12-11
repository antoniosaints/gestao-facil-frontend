import { registerModoFacilPolicy } from '@/modofacil/bootstrap'
import { modoFacilRoutes } from '@/modofacil/routes'
import { env } from '@/utils/dotenv'
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import type { RestauranteCapability } from '@/repositories/restaurante-repository'
import type { OuriveCapability } from '@/repositories/ourive-repository'
import { useUiStore } from '@/stores/ui/uiStore'
import { registerRouteLoading } from './routeLoading'

type RouteMeta = {
  meta?: {
    isPublic?: boolean
    layout?: 'main' | 'default' | 'admin'
    permissao?: number
    modulo?: string | string[]
    customerMode?: string
    restauranteCapability?: RestauranteCapability
    ouriveCapability?: OuriveCapability
  }
}

type RouteInterface = RouteRecordRaw & RouteMeta

const routes: RouteInterface[] = [
  {
    path: '/integracoes/api',
    name: 'api-integracoes',
    component: () => import('@/pages/api/ApiPage.vue'),
    meta: { layout: 'main', permissao: 4, modulo: 'api' },
  },
  ...modoFacilRoutes,
  {
    path: '/apps/acesso',
    name: 'apps-acesso',
    component: () => import('@/pages/store/AppAccessPage.vue'),
    meta: { layout: 'main' },
  },
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/navegacao/NavigationHome.vue'),
    meta: {
      layout: 'main',
    },
  },
  {
    path: '/dashboard',
    name: 'dashboard-main',
    component: () => {
      if (env.VITE_MODE_SYSTEM === 'arena') {
        return import('@/pages/arena/comandas/Dashboard.vue')
      }
      return import('@/pages/dashboard/Dashboard.vue')
    },
    meta: {
      layout: 'main',
    },
  },
  {
    path: '/navegacao/:moduleKey',
    name: 'navegacao-cards-modulo',
    component: () => import('@/pages/navegacao/CardsNavigationHub.vue'),
    meta: {
      layout: 'main',
    },
  },
  {
    path: '/publico',
    name: 'publico',
    meta: {
      isPublic: true,
    },
    children: [
      {
        path: ':contaId/cadastro',
        name: 'publico-cadastro',
        component: () => import('@/pages/clientes/publico/CadastroCliente.vue'),
        meta: {
          isPublic: true,
        },
      },
      {
        path: ':contaId/ordem-servico/:ordemId',
        name: 'publico-ordem-servico-assinatura',
        component: () => import('@/pages/servicos/os/publico/OrdemServicoCliente.vue'),
        meta: {
          isPublic: true,
        },
      },
    ],
  },
  {
    path: '/catalogo/:contaId',
    name: 'catalogo-publico',
    component: () => import('@/pages/produtos/publico/CatalogoPublico.vue'),
    meta: {
      isPublic: true,
    },
  },
  {
    path: '/entregador',
    name: 'restaurante-entregador',
    component: () => import('@/pages/restaurante/EntregadorPwa.vue'),
    meta: { isPublic: true },
  },
  {
    path: '/lojas/:slug',
    name: 'loja-publica',
    component: () => import('@/pages/loja/publico/LojaPublica.vue'),
    meta: { isPublic: true },
  },
  {
    path: '/emprestimo',
    name: 'emprestimo-publico',
    component: () => import('@/pages/financeiro/emprestimos/Publico.vue'),
    meta: { isPublic: true },
  },
  {
    path: '/reservar/:slug',
    name: 'reservas-publica',
    component: () => import('@/pages/reservas/publico/Reservar.vue'),
    meta: { isPublic: true },
  },
  {
    path: '/reservar/:slug/reserva/:publicId',
    name: 'reservas-publica-gerenciar',
    component: () => import('@/pages/reservas/publico/GerenciarReserva.vue'),
    meta: { isPublic: true },
  },
  ...([
    ['login', 'login'],
    ['cadastro', 'register'],
    ['esqueci-senha', 'forgot'],
    ['redefinir-senha', 'reset'],
    ['verificar', 'verify'],
    ['conta', 'account'],
  ].map(([path, customerMode]) => ({
    path: `/lojas/:slug/${path}`,
    name: `loja-cliente-${customerMode}`,
    component: () => import('@/pages/loja/publico/ContaCliente.vue'),
    meta: { isPublic: true, customerMode },
  })) as RouteInterface[]),
  {
    path: '/site',
    name: 'site-page',
    meta: {
      isPublic: true,
    },
    children: [
      {
        path: '',
        name: 'site-home',
        component: () => import('@/pages/site/HomePage.vue'),
      },
      {
        path: 'solucoes/:nicho',
        name: 'site-nicho',
        component: () => import('@/pages/site/NichePage.vue'),
      },
      {
        path: 'cadastro',
        name: 'site-sobre',
        component: () => import('@/pages/site/CadastroSite.vue'),
      },
      {
        path: 'termos-politica',
        name: 'site-termos-politica',
        component: () => import('@/pages/site/TermosPolitica.vue'),
      },
    ],
  },
  {
    path: '/admin',
    name: 'admin-page',
    redirect: { name: 'admin-home' },
    meta: {
      permissao: 100,
      layout: 'admin',
    },
    children: [
      {
        path: '',
        name: 'admin-home',
        component: () => import('@/pages/admin/dashboard/DashboardAdmin.vue'),
      },
      {
        path: 'navegacao/:moduleKey',
        name: 'admin-navegacao-cards-modulo',
        component: () => import('@/pages/navegacao/CardsNavigationHub.vue'),
      },
      {
        path: 'assinantes',
        name: 'admin-assinantes',
        component: () => import('@/pages/admin/assinantes/Home.vue'),
      },
      {
        path: 'whatsapp',
        name: 'admin-whatsapp',
        component: () => import('@/pages/admin/whatsapp/Home.vue'),
      },
      {
        path: 'suporte',
        name: 'admin-suporte',
        component: () => import('@/pages/admin/suporte/Home.vue'),
      },
      {
        path: 'faturas',
        name: 'admin-faturas',
        component: () => import('@/pages/admin/faturas/Home.vue'),
      },
      {
        path: 'financeiro/painel',
        name: 'admin-financeiro-painel',
        component: () => import('@/pages/admin/financeiro/PainelFinanceiro.vue'),
      },
      {
        path: 'insights',
        name: 'admin-insights',
        component: () => import('@/pages/admin/monitoramento/Home.vue'),
      },
      {
        path: 'informativos',
        name: 'admin-informativos',
        component: () => import('@/pages/admin/informativos/Home.vue'),
      },
      {
        path: 'bugs',
        name: 'admin-bugs',
        component: () => import('@/pages/admin/bugs/Home.vue'),
      },
      {
        path: 'configuracoes',
        name: 'admin-configuracoes',
        component: () => import('@/pages/admin/configuracoes/Home.vue'),
      },
      {
        path: 'site',
        name: 'admin-site',
        component: () => import('@/pages/admin/site/Home.vue'),
      },
      {
        path: 'inteligencia/modelos',
        name: 'admin-ia-modelos',
        component: () => import('@/pages/admin/inteligencia/Modelos.vue'),
      },
      {
        path: 'inteligencia/chaves',
        name: 'admin-ia-chaves',
        component: () => import('@/pages/admin/inteligencia/Chaves.vue'),
      },
      {
        path: 'inteligencia/core',
        name: 'admin-ia-core',
        component: () => import('@/pages/admin/inteligencia/CoreIA.vue'),
      },
      {
        path: 'inteligencia/consumo',
        name: 'admin-ia-consumo',
        component: () => import('@/pages/admin/inteligencia/Consumo.vue'),
      },
    ],
  },
  {
    path: '/administracao',
    name: 'administracao',
    redirect: { name: 'usuarios' },
    children: [
      {
        path: 'usuarios',
        name: 'usuarios',
        component: () => import('@/pages/usuarios/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
        },
      },
    ],
  },
  {
    path: '/changelog',
    name: 'changelog',
    redirect: { name: 'changelog-home' },
    children: [
      {
        path: '',
        name: 'changelog-home',
        component: () => import('@/pages/configs/ChangelogPage.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
        },
      },
    ],
  },
  {
    path: '/vendas',
    name: 'vendas',
    children: [
      {
        path: '',
        name: 'vendas-home',
        component: () => {
          if (env.VITE_MODE_SYSTEM === 'arena') {
            return import('@/pages/arena/vendas/ComandaListagem.vue')
          }
          return import('@/pages/vendas/VendasHome.vue')
        },
        meta: {
          layout: 'main',
          permissao: 2,
        },
      },
      {
        path: ':id',
        name: 'vendas-detalhes',
        component: () => import('@/pages/vendas/VendasHome.vue'),
        meta: { layout: 'main', permissao: 2 },
      },
      {
        path: 'dashboard',
        name: 'vendas-dashboard',
        component: () => import('@/pages/vendas/dashboard/DashboardVendas.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'pdv',
        name: 'vendas-pdv',
        component: () => import('@/pages/vendas/formulario/PDV.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
        },
      },
      {
        path: 'caixas',
        name: 'vendas-caixas',
        component: () => import('@/pages/vendas/caixas/CaixasHome.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
        },
      },
    ],
  },
  {
    path: '/comandas',
    name: 'comandas',
    redirect: { name: 'restaurante-comandas' },
  },
  {
    path: '/metas',
    name: 'metas',
    component: () => import('@/pages/metas/Home.vue'),
    meta: {
      layout: 'main',
      permissao: 1,
    },
  },
  {
    path: '/agendamento/:conta',
    name: 'reservar-horario',
    // Página pública de reserva. Disponível também no ERP (Arena é um módulo da loja),
    // não apenas no build dedicado do modo arena.
    component: () => import('@/pages/arena/publico/ReservarHorario.vue'),
    meta: {
      isPublic: true,
    },
  },
  {
    path: '/loja',
    name: 'loja',
    children: [
      {
        path: '',
        name: 'loja-home',
        component: () => import('@/pages/store/StorePage.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
        },
      },
    ],
  },
  {
    path: '/chat',
    name: 'chat',
    children: [
      {
        path: 'ia',
        name: 'ia',
        component: () => import('@/pages/agente/ChatPage.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
          modulo: 'core-ia',
        },
      },
      {
        path: 'local',
        name: 'local',
        component: () => import('@/pages/chats/ChatLocal.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
        },
      },
    ],
  },
  {
    path: '/whatsapp',
    name: 'whatsapp',
    component: () => import('@/pages/whatsapp/WhatsAppPage.vue'),
    meta: {
      layout: 'main',
      permissao: 5,
      modulo: 'whatsapp',
    },
  },
  {
    path: '/loja-virtual',
    name: 'loja-virtual',
    component: () => import('@/pages/loja/LojaVirtualPage.vue'),
    meta: {
      layout: 'main',
      permissao: 2,
      modulo: 'loja-virtual',
    },
  },
  {
    path: '/notas-fiscais',
    name: 'notas-fiscais',
    redirect: { name: 'notas-fiscais-painel' },
    meta: { modulo: 'notas-fiscais' },
    children: [
      {
        path: 'painel',
        name: 'notas-fiscais-painel',
        component: () => import('@/pages/notas-fiscais/Painel.vue'),
        meta: { layout: 'main', permissao: 3 },
      },
      {
        path: 'nfs-e',
        name: 'notas-fiscais-nfse',
        component: () => import('@/pages/notas-fiscais/Nfse.vue'),
        meta: { layout: 'main', permissao: 3 },
      },
      {
        path: 'configuracoes',
        name: 'notas-fiscais-configuracoes',
        component: () => import('@/pages/notas-fiscais/Configuracoes.vue'),
        meta: { layout: 'main', permissao: 4 },
      },
      {
        path: 'homologacao',
        name: 'notas-fiscais-homologacao',
        component: () => import('@/pages/notas-fiscais/Homologacao.vue'),
        meta: { layout: 'main', permissao: 4 },
      },
      {
        path: 'relatorio',
        name: 'notas-fiscais-relatorio',
        component: () => import('@/pages/notas-fiscais/Relatorio.vue'),
        meta: { layout: 'main', permissao: 3 },
      },
      {
        path: 'nf-e',
        name: 'notas-fiscais-nfe',
        component: () => import('@/pages/notas-fiscais/Documentos.vue'),
        props: {
          tipo: 'NFE',
          title: 'NF-e',
          description: 'Notas de produtos vinculadas às vendas e processadas pelo emissor fiscal.',
        },
        meta: { layout: 'main', permissao: 3 },
      },
      {
        path: 'nfc-e',
        name: 'notas-fiscais-nfce',
        component: () => import('@/pages/notas-fiscais/Documentos.vue'),
        props: {
          tipo: 'NFCE',
          title: 'NFC-e',
          description: 'Emissões ao consumidor iniciadas diretamente no PDV.',
        },
        meta: { layout: 'main', permissao: 3 },
      },
    ],
  },
  {
    path: '/atendimento',
    name: 'atendimento',
    component: () => import('@/pages/atendimento/AtendimentoPage.vue'),
    meta: {
      layout: 'main',
      permissao: 2,
      modulo: 'atendimento',
    },
  },
  {
    path: '/atendimento/painel',
    name: 'atendimento-painel',
    component: () => import('@/pages/atendimento/PainelAtendimento.vue'),
    meta: {
      layout: 'main',
      permissao: 2,
      modulo: 'atendimento',
    },
  },
  {
    path: '/atendimento/contatos',
    name: 'atendimento-contatos',
    component: () => import('@/pages/atendimento/ContatosAtendimento.vue'),
    meta: {
      layout: 'main',
      permissao: 2,
      modulo: 'atendimento',
    },
  },
  {
    path: '/atendimento/agentes',
    name: 'atendimento-agentes',
    component: () => import('@/pages/atendimento/AgentesAtendimento.vue'),
    meta: {
      layout: 'main',
      permissao: 2,
      modulo: ['atendimento', 'core-ia'],
    },
  },
  {
    path: '/atendimento/relatorios',
    name: 'atendimento-relatorios',
    component: () => import('@/pages/atendimento/RelatoriosAtendimento.vue'),
    meta: {
      layout: 'main',
      permissao: 2,
      modulo: 'atendimento',
    },
  },
  {
    path: '/arena',
    name: 'arena',
    children: [
      {
        path: '',
        name: 'arena-dashboard',
        component: () => import('@/pages/arena/comandas/Dashboard.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
          modulo: 'arena',
        },
      },
      {
        path: 'painel',
        name: 'arena-painel',
        component: () => import('@/pages/arena/reservas/PainelReservas.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
          modulo: 'arena',
        },
      },
      {
        path: 'comandas',
        name: 'arena-comandas',
        component: () => import('@/pages/arena/vendas/ComandaListagem.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
          modulo: 'arena',
        },
      },
      {
        path: 'vendas',
        name: 'arena-vendas',
        component: () => import('@/pages/arena/vendas/VendasListagem.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
          modulo: 'arena',
        },
      },
      {
        path: 'reservas',
        name: 'arena-reservas',
        component: () => import('@/pages/arena/reservas/ReservasListagem.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
          modulo: 'arena',
        },
      },
      {
        path: 'quadras',
        name: 'arena-quadras',
        component: () => import('@/pages/arena/quadras/QuadrasListagem.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
          modulo: 'arena',
        },
      },
      {
        path: 'calendario',
        name: 'arena-calendario',
        component: () => import('@/pages/arena/reservas/CalendarioReservas.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
          modulo: 'arena',
        },
      },
    ],
  },
  {
    path: '/reservas',
    name: 'reservas',
    redirect: { name: 'reservas-painel' },
    children: [
      {
        path: 'painel',
        name: 'reservas-painel',
        component: () => import('@/pages/reservas/Painel.vue'),
        meta: { layout: 'main', permissao: 1, modulo: 'reservas' },
      },
      {
        path: 'lista',
        name: 'reservas-lista',
        component: () => import('@/pages/reservas/Home.vue'),
        meta: { layout: 'main', permissao: 1, modulo: 'reservas' },
      },
      {
        path: 'calendario',
        name: 'reservas-calendario',
        component: () => import('@/pages/reservas/Calendario.vue'),
        meta: { layout: 'main', permissao: 1, modulo: 'reservas' },
      },
      {
        path: 'recursos',
        name: 'reservas-recursos',
        component: () => import('@/pages/reservas/Recursos.vue'),
        meta: { layout: 'main', permissao: 4, modulo: 'reservas' },
      },
      {
        path: 'configuracoes',
        name: 'reservas-configuracoes',
        component: () => import('@/pages/reservas/Configuracoes.vue'),
        meta: { layout: 'main', permissao: 4, modulo: 'reservas' },
      },
    ],
  },
  {
    path: '/restaurante',
    name: 'restaurante',
    redirect: { name: 'restaurante-painel' },
    children: [
      {
        path: 'painel',
        name: 'restaurante-painel',
        component: () => import('@/pages/restaurante/Painel.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'PEDIDOS_VISUALIZAR',
        },
      },
      {
        path: 'salao',
        name: 'restaurante-salao',
        component: () => import('@/pages/restaurante/Salao.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'SALAO_VISUALIZAR',
        },
      },
      {
        path: 'comandas',
        name: 'restaurante-comandas',
        component: () => import('@/pages/comandas/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'COMANDAS_OPERAR',
        },
      },
      {
        path: 'kds',
        name: 'restaurante-kds',
        component: () => import('@/pages/restaurante/Kds.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'KDS_VISUALIZAR',
        },
      },
      {
        path: 'impressao',
        name: 'restaurante-impressao',
        component: () => import('@/pages/restaurante/Impressao.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'IMPRESSAO_VISUALIZAR',
        },
      },
      {
        path: 'cardapio',
        name: 'restaurante-cardapio',
        component: () => import('@/pages/restaurante/Cardapio.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'CARDAPIO_CONFIGURAR',
        },
      },
      {
        path: 'pedidos',
        name: 'restaurante-pedidos',
        component: () => import('@/pages/restaurante/Pedidos.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'PEDIDOS_VISUALIZAR',
        },
      },
      {
        path: 'caixas',
        name: 'restaurante-caixas',
        component: () => import('@/pages/restaurante/Caixas.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'PEDIDOS_VISUALIZAR',
        },
      },
      {
        path: 'acompanhar-entregas',
        name: 'restaurante-acompanhar-entregas',
        component: () => import('@/pages/restaurante/AcompanharEntregas.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'PEDIDOS_VISUALIZAR',
        },
      },
      {
        path: 'fidelidade',
        name: 'restaurante-fidelidade',
        component: () => import('@/pages/restaurante/Fidelidade.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'CONFIGURACOES_GERENCIAR',
        },
      },
      {
        path: 'configuracoes',
        name: 'restaurante-configuracoes',
        component: () => import('@/pages/restaurante/Configuracoes.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
          modulo: 'restaurante-delivery',
          restauranteCapability: 'CONFIGURACOES_GERENCIAR',
        },
      },
    ],
  },
  {
    path: '/financeiro',
    name: 'financeiro',
    redirect: { name: 'lancamentos-financeiro' },
    children: [
      { path: 'caixinhas', name: 'financeiro-caixinhas', component: () => import('@/pages/financeiro/planejamento/Caixinhas.vue'), meta: { layout: 'main', permissao: 3, title: 'Caixinhas' } },
      { path: 'cartoes', name: 'financeiro-cartoes', component: () => import('@/pages/financeiro/planejamento/Cartoes.vue'), meta: { layout: 'main', permissao: 3, title: 'Cartões de crédito' } },
      {
        path: 'lancamentos',
        name: 'lancamentos-financeiro',
        component: () => import('@/pages/financeiro/lancamentos/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'emprestimos',
        name: 'financeiro-emprestimos',
        component: () => import('@/pages/financeiro/emprestimos/Home.vue'),
        meta: { layout: 'main', permissao: 3, title: 'Empréstimos' },
      },
      {
        path: 'acompanhamento',
        name: 'lancamentos-acompanhamento',
        component: () => import('@/pages/financeiro/lancamentos/AcompanhamentoMensal.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'contas-a-receber',
        name: 'financeiro-contas-receber',
        component: () => import('@/pages/financeiro/lancamentos/ContasAReceber.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'contas-a-pagar',
        name: 'financeiro-contas-pagar',
        component: () => import('@/pages/financeiro/lancamentos/ContasAPagar.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'assinaturas-a-pagar',
        name: 'financeiro-assinaturas-pagar',
        component: () => import('@/pages/financeiro/assinaturas-pagar/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'inadimplencia',
        name: 'financeiro-inadimplencia',
        component: () => import('@/pages/financeiro/inadimplencia/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'cobrancas',
        name: 'lancamentos-cobrancas',
        component: () => import('@/pages/financeiro/cobrancas/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
        },
      },
      {
        path: 'demonstrativo',
        name: 'financeiro-demonstrativo',
        component: () => import('@/pages/financeiro/demonstrativo/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'categorias',
        name: 'financeiro-categorias',
        component: () => import('@/pages/financeiro/categorias/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'contas',
        name: 'financeiro-contas',
        component: () => import('@/pages/financeiro/contas/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'contas/:id',
        name: 'financeiro-conta-detalhes',
        component: () => import('@/pages/financeiro/contas/Detalhes.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'detalhes',
        name: 'lancamentos-financeiro-detalhes',
        component: () => import('@/pages/financeiro/lancamentos/Detalhes.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'painel',
        name: 'lancamentos-financeiro-dashboard',
        component: () => import('@/pages/financeiro/lancamentos/Dashboard.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
    ],
  },
  {
    path: '/produtos',
    name: 'produtos',
    children: [
      {
        path: '',
        name: 'produtos-home',
        component: () => import('@/pages/produtos/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
        },
      },
      {
        path: 'detalhes',
        name: 'produtos-detalhes',
        component: () => import('@/pages/produtos/others/DetalhesProduto.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
        },
      },
      {
        path: 'categorias',
        name: 'produtos-categorias',
        component: () => import('@/pages/produtos/categorias/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
        },
      },
      {
        path: 'dashboard',
        name: 'produtos-dashboard',
        component: () => import('@/pages/produtos/dashboard/DashboardProdutos.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
        },
      },
      {
        path: 'combos',
        name: 'produtos-combos',
        component: () => import('@/pages/produtos/combos/CombosPage.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
          modulo: 'combos',
        },
      },
      {
        path: 'reposicao',
        name: 'produtos-reposicao',
        component: () => import('@/pages/produtos/reposicao/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
        },
      },
      {
        path: 'movimentacoes',
        name: 'produtos-movimentacoes',
        component: () => import('@/pages/produtos/movimentacoes/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
        },
      },
    ],
  },
  {
    path: '/assinaturas',
    name: 'assinaturas',
    redirect: { name: 'assinaturas-painel' },
    meta: {
      modulo: 'assinaturas',
    },
    children: [
      {
        path: 'painel',
        name: 'assinaturas-painel',
        component: () => import('@/pages/assinaturas/Painel.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'assinaturas',
        name: 'assinaturas-home',
        component: () => import('@/pages/assinaturas/AssinaturasHome.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'assinaturas/:id',
        name: 'assinaturas-detalhes',
        component: () => import('@/pages/assinaturas/DetalhesAssinatura.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'planos',
        name: 'assinaturas-planos',
        component: () => import('@/pages/assinaturas/PlanosHome.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'cobrancas',
        name: 'assinaturas-cobrancas',
        component: () => import('@/pages/assinaturas/CobrancasHome.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'comodatos',
        name: 'assinaturas-comodatos',
        component: () => import('@/pages/assinaturas/ComodatosHome.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
    ],
  },
  {
    path: '/assinatura',
    name: 'assinatura',
    redirect: { name: 'assinatura-resumo' },
    children: [
      {
        path: 'assinar',
        name: 'assinatura-home',
        component: () => import('@/pages/assinatura/AssinaturaPage.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
      {
        path: 'resumo',
        name: 'assinatura-resumo',
        component: () => import('@/pages/assinatura/ResumoAssinatura.vue'),
        meta: {
          layout: 'main',
          permissao: 3,
        },
      },
    ],
  },
  {
    path: '/servicos',
    name: 'servicos',
    redirect: { name: 'servicos-listagem' },
    children: [
      {
        path: '',
        name: 'servicos-listagem',
        component: () => import('@/pages/servicos/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
        },
      },
      {
        path: 'os',
        name: 'servicos-ordens-servicos',
        component: () => import('@/pages/servicos/os/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
        },
      },
      {
        path: 'os/:id',
        name: 'servicos-ordem-detalhes',
        component: () => import('@/pages/servicos/os/Home.vue'),
        meta: { layout: 'main', permissao: 2 },
      },
      {
        path: 'painel',
        name: 'perfil-servicos',
        component: () => import('@/pages/servicos/Dashboard.vue'),
        meta: {
          layout: 'main',
          permissao: 5,
        },
      },
    ],
  },
  {
    path: '/ourive',
    name: 'ourive',
    redirect: { name: 'ourive-painel' },
    children: [
      {
        path: '',
        name: 'ourive-painel',
        component: () => import('@/pages/ourive/Dashboard.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'VISUALIZAR' },
      },
      {
        path: 'ordens',
        name: 'ourive-ordens',
        component: () => import('@/pages/ourive/Ordens.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'VISUALIZAR' },
      },
      {
        path: 'ordens/:id',
        name: 'ourive-ordem',
        component: () => import('@/pages/ourive/OrdemDetalhe.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'VISUALIZAR' },
      },
      {
        path: 'producao',
        name: 'ourive-producao',
        component: () => import('@/pages/ourive/Producao.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'PRODUCAO' },
      },
      {
        path: 'pedidos-compra',
        name: 'ourive-pedidos-compra',
        component: () => import('@/pages/ourive/PedidosCompra.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'PRODUCAO' },
      },
      {
        path: 'sobras',
        name: 'ourive-sobras',
        component: () => import('@/pages/ourive/Sobras.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'PRODUCAO' },
      },
      {
        path: 'financeiro',
        name: 'ourive-financeiro',
        component: () => import('@/pages/ourive/Financeiro.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'PAGAMENTOS' },
      },
      {
        path: 'pecas',
        name: 'ourive-pecas',
        component: () => import('@/pages/ourive/Pecas.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'RECEBER' },
      },
      {
        path: 'equipe',
        name: 'ourive-equipe',
        component: () => import('@/pages/ourive/Equipe.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'EQUIPE' },
      },
      {
        path: 'comissoes',
        name: 'ourive-comissoes',
        component: () => import('@/pages/ourive/Comissoes.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'VISUALIZAR' },
      },
      {
        path: 'relatorios',
        name: 'ourive-relatorios',
        component: () => import('@/pages/ourive/Relatorios.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'RELATORIOS' },
      },
      {
        path: 'configuracoes',
        name: 'ourive-configuracoes',
        component: () => import('@/pages/ourive/Configuracoes.vue'),
        meta: { layout: 'main', modulo: 'ourives', ouriveCapability: 'CONFIGURAR' },
      },
    ],
  },
  {
    path: '/ourive/orcamento/:token',
    name: 'ourive-orcamento-publico',
    component: () => import('@/pages/ourive/OrcamentoPublico.vue'),
    meta: { layout: 'default', isPublic: true },
  },
  {
    path: '/usuario',
    name: 'usuario',
    redirect: { name: 'perfil-usuario' },
    children: [
      {
        path: 'perfil',
        name: 'perfil-usuario',
        component: () => import('@/pages/perfil/PerfilUsuario.vue'),
        meta: {
          layout: 'main',
          permissao: 1,
        },
      },
    ],
  },
  {
    path: '/clientes',
    name: 'clientes',
    children: [
      {
        path: '',
        name: 'clientes-tabela',
        component: () => import('@/pages/clientes/Home.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
        },
      },
      {
        path: ':id',
        name: 'clientes-detalhes',
        component: () => import('@/pages/clientes/DetalhesCliente.vue'),
        meta: {
          layout: 'main',
          permissao: 2,
        },
      },
    ],
  },
  {
    path: '/configuracoes',
    name: 'configuracoes',
    children: [
      {
        path: '',
        name: 'configuracoes-home',
        component: () => import('@/pages/configs/ConfiguracaoPage.vue'),
        meta: {
          layout: 'main',
          permissao: 4,
        },
      },
    ],
  },
  {
    path: '/login',
    name: 'login',
    component: () => {
      return env.VITE_MODE_SYSTEM === 'arena'
        ? import('@/pages/auth/LoginPageArena.vue')
        : import('@/pages/auth/LoginPage.vue')
    },
    meta: {
      isPublic: true,
    },
  },
  {
    path: '/restaurante/:slug/conta',
    name: 'restaurante-conta-publica',
    component: () => import('@/pages/restaurante/CardapioPublico.vue'),
    meta: { isPublic: true },
  },
  {
    path: '/restaurante/:slug',
    name: 'restaurante-cardapio-publico',
    component: () => import('@/pages/restaurante/CardapioPublico.vue'),
    meta: { isPublic: true },
  },
  {
    path: '/restaurante/:slug/promocoes',
    name: 'restaurante-promocoes-publica',
    component: () => import('@/pages/restaurante/CardapioPublico.vue'),
    meta: { isPublic: true },
  },
  {
    path: '/redefinir-senha',
    name: 'redefinir-senha',
    component: () => import('@/pages/auth/ResetPasswordPage.vue'),
    meta: {
      isPublic: true,
    },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'notfound',
    component: () => import('@/pages/errors/NotFound.vue' as string),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition

    if (to.hash) {
      return {
        el: to.hash,
        top: 80,
        behavior: 'smooth',
      }
    }

    return { top: 0 }
  },
})

export const isRouteLoading = registerRouteLoading(router, () => useUiStore().usaCarregamentoAnimado)
registerModoFacilPolicy(router)

export default router
