<template>
  <div class="bg-body min-h-screen overflow-hidden flex flex-col">
    <SiteNavigation v-if="!store.kdsImersivo && store.usaNavegacaoSite" :menu="sidebarMenu" />
    <HeaderMenu v-else-if="!store.kdsImersivo" />
    <!-- Botão de abrir menu (mobile) -->
    <button
      v-if="!store.kdsImersivo && !store.usaNavegacaoSemSidebar"
      type="button"
      aria-label="Abrir menu de navegação"
      :aria-expanded="store.openSidebar"
      @click="store.toggleSidebar"
      class="mobile-navigation-launcher md:hidden fixed flex items-center right-0 w-10 h-14 pl-3 pr-0 z-30 bg-primary/70 text-gray-200 dark:text-gray-300 px-2 py-3 rounded-l-full shadow-lg"
    >
      <PanelRightClose />
    </button>
    <RouterLink
      v-else-if="!store.kdsImersivo && store.usaNavegacaoPorCards"
      to="/"
      class="mobile-navigation-launcher md:hidden fixed right-0 z-30 flex h-14 w-10 items-center rounded-l-full bg-primary/70 pl-3 text-primary-foreground shadow-lg"
    >
      <LayoutGrid class="h-5 w-5" />
      <span class="sr-only">Abrir módulos</span>
    </RouterLink>
    <!-- Sidebar -->
    <SidebarV2 v-if="!store.kdsImersivo && store.usaNavegacaoSideV2" :menu="sidebarMenu" />
    <aside
      v-else-if="!store.kdsImersivo && !store.usaNavegacaoSemSidebar"
      id="sidebar-content-sistema"
      class="fixed overflow-auto top-0 flex flex-col justify-between hidden_scrollbar left-0 h-full w-full border-r md:w-64 bg-sidebar p-4 space-y-4 transform transition-transform duration-300 ease-in-out z-40"
      :class="{ '-translate-x-full': !store.openSidebar }"
    >
      <!-- <TopMenu /> -->
      <div>
        <NavUserSidebar variant="sidebar" />
        <SidebarMenu :menu="sidebarMenu" />
      </div>
      <div>
        <InstallAppButton />
        <InformativosStatusButton v-if="store.isMobile" sidebar class="mb-2" />
        <div class="grid grid-cols-12 gap-2 items-center justify-center">
          <LogoutButton class="col-span-10 md:col-span-12" />
          <ColorToggle class="col-span-2 h-full w-full" v-if="store.isMobile" />
        </div>
        <button
          @click="store.toggleSidebar"
          class="md:hidden mt-4 flex items-center border border-gray-400 dark:border-gray-500 gap-2 px-4 py-3 rounded-lg transition bg-sidebar text-white w-full justify-center"
        >
          <i class="fa-solid fa-circle-xmark mr-1"></i> Fechar
        </button>
      </div>
    </aside>
    <main
      id="container-main-app-sistema"
      class="min-h-0 flex-1 overflow-y-auto mt-0 text-gray-700 transition-all duration-300 ease-in-out dark:text-gray-300"
      :class="{
        'md:ml-64':
          !store.kdsImersivo &&
          store.openSidebar &&
          !store.usaNavegacaoSemSidebar &&
          !store.usaNavegacaoSideV2,
        'md:ml-72': !store.kdsImersivo && store.openSidebar && store.usaNavegacaoSideV2,
        'p-0': isFullscreenContent,
        'px-6 pb-6 pt-6 mobile-page-content': !isFullscreenContent,
      }"
    >
      <div
        :class="isFullscreenContent ? 'h-full max-w-none' : 'mx-auto max-w-8xl'"
        id="content"
      >
        <!-- O header é hidden md:flex, então no mobile o badge de suporte
                     não apareceria. Aqui ele cobre esse caso. -->
        <div v-if="!isFullscreenContent && isSupportActive()" class="mb-4 flex justify-end md:hidden">
          <SupportBadge />
        </div>
        <div
          v-if="!isFullscreenContent"
          class="page-notices mb-2 flex flex-wrap items-center justify-between gap-2"
        >
          <AlertTopbar />
          <RestaurantModeAccess />
          <MonetaryVisibilityToggle class="ml-auto md:hidden" />
        </div>
        <div
          v-if="!store.usaCarregamentoAnimado && !store.kdsImersivo && (store.loading || progress > 0)"
          class="absolute hidden md:block top-14 h-2 transition-all duration-100 ease-linear"
          :style="{ width: progress + '%' }"
          :class="{
            'bg-primary/50': env.VITE_MODE_SYSTEM === 'erp',
            'bg-success/50': env.VITE_MODE_SYSTEM === 'arena',
            'left-[16rem]': store.openSidebar && !store.usaNavegacaoSideV2,
            'left-72': store.openSidebar && store.usaNavegacaoSideV2,
            'left-0': !store.openSidebar,
          }"
        ></div>

        <slot v-if="!loading" />
        <div
          v-else
          class="flex h-[calc(100vh-12rem)] flex-col items-center justify-center gap-4"
        >
          <div
            class="animate-spin rounded-full h-16 w-16 border-b-2 border-primary dark:border-primary-dark"
          ></div>
          <p class="ml-2 text-primary dark:text-primary-dark">
            Carregando informações do usuário...
          </p>
        </div>
      </div>
    </main>
    <InstallPrompt v-if="!store.kdsImersivo" />
    <ConfirmModal />
    <CoreIaWidget v-if="!store.kdsImersivo" />
    <TourOverlay v-if="!store.kdsImersivo" />
    <TourPicker v-if="!store.kdsImersivo" />
  </div>
</template>

<script setup lang="ts">
import MonetaryVisibilityToggle from '@/components/financeiro/MonetaryVisibilityToggle.vue'
import ColorToggle from '@/components/layout/colorToggle.vue'
import HeaderMenu from '@/components/layout/headerMenu.vue'
import SiteNavigation from '@/components/layout/SiteNavigation.vue'
import SidebarMenu from '@/components/layout/sidebarMenu.vue'
import SidebarV2 from '@/components/layout/SidebarV2.vue'
import { filterSidebarMenuByVisibility, sidebarMenuOptions } from './options'
import LogoutButton from '@/components/layout/logoutButton.vue'
import { useUiStore } from '@/stores/ui/uiStore'
import InstallPrompt from '@/components/layout/installPrompt.vue'
import InstallAppButton from '@/components/layout/InstallAppButton.vue'
import InformativosStatusButton from '@/components/layout/InformativosStatusButton.vue'
import AlertTopbar from '@/components/layout/alertTopbar.vue'
import SupportBadge from '@/components/layout/SupportBadge.vue'
import { isSupportActive } from '@/utils/supportSession'
import { LayoutGrid, PanelRightClose } from 'lucide-vue-next'
import ConfirmModal from '@/components/hooks/ConfirmModal.vue'
import CoreIaWidget from '@/components/ia/CoreIaWidget.vue'
import TourOverlay from '@/components/onboarding/TourOverlay.vue'
import TourPicker from '@/components/onboarding/TourPicker.vue'
import { useTour } from '@/composables/useTour'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { pagePermission } from '@/permissions/pagePolicy'
import { canPerform } from '@/hooks/authorize'
import { entrarNaConta } from '@/pluguins/socket'
import NavUserSidebar from '@/components/layout/navUserSidebar.vue'
import { updateMetaTags } from '@/utils/theme'
import { env } from '@/utils/dotenv'
import { useSocketEvent } from '@/composables/useSocketEvent'
import { useRestaurantPrintAgent } from '@/stores/restaurante/useRestaurantPrintAgent'
import RestaurantModeAccess from '@/components/restaurante/RestaurantModeAccess.vue'
const store = useUiStore()
const route = useRoute()
const accessRouter = useRouter()
const printAgent = useRestaurantPrintAgent()
const loading = ref(false)
const sidebarMenu = computed(() => {
  return filterSidebarMenuByVisibility(
    sidebarMenuOptions(
      store.permissoes,
      store.appModules,
      store.restaurantAccess.capabilities,
      store.ouriveAccess.capabilities,
      store.usuarioLogged,
    ),
    store.visibleMenuKeys,
    store.usuarioLogged.permissao === 'root',
    store.hiddenSubmenuKeys,
  )
})
const isFullscreenContent = computed(
  () => route.name === 'ia' || route.name === 'restaurante-acompanhar-entregas' || store.kdsImersivo,
)
const isRestaurantRoute = computed(() =>
  route.matched.some((record) => record.path === '/restaurante'),
)

type RestaurantOrderSocketEvent = {
  pedidoId?: number
  reason?: string
}

const newOrderReasons = new Set(['created', 'manual-created', 'table-created'])
const alertedOrderIds = new Map<number, number>()
let orderAlertAudio: HTMLAudioElement | null = null
let lastOrderAlertAt = 0

function playNewRestaurantOrderAlert(payload: RestaurantOrderSocketEvent) {
  if (!isRestaurantRoute.value || !newOrderReasons.has(payload?.reason || '')) return

  const pedidoId = Number(payload?.pedidoId)
  if (!Number.isInteger(pedidoId) || pedidoId <= 0) return

  const now = Date.now()
  const alreadyAlertedAt = alertedOrderIds.get(pedidoId)
  if (alreadyAlertedAt && now - alreadyAlertedAt < 30_000) return
  alertedOrderIds.set(pedidoId, now)
  for (const [id, alertedAt] of alertedOrderIds) {
    if (now - alertedAt > 30_000) alertedOrderIds.delete(id)
  }

  // Eventos simultâneos podem chegar muito próximos; um único toque já comunica
  // a chegada e evita reiniciar o áudio em sequência.
  if (now - lastOrderAlertAt < 400) return
  lastOrderAlertAt = now

  try {
    orderAlertAudio ??= new Audio('/audios/cash.mp3')
    orderAlertAudio.preload = 'auto'
    orderAlertAudio.currentTime = 0
    void orderAlertAudio.play().catch(() => undefined)
  } catch {
    // O navegador pode bloquear áudio antes da primeira interação do usuário.
  }
}
window.addEventListener('resize', () => {
  if (store.usaNavegacaoSemSidebar) return
  if (window.innerWidth < 768) {
    store.openSidebar = false
  } else {
    store.openSidebar = true
  }
})

const progress = ref(0)

watch(
  () => store.loading,
  (v) => {
    if (v) startProgress()
    else finishProgress()
  },
)

watch(
  () => store.usaNavegacaoSemSidebar,
  (withoutSidebar) => {
    store.openSidebar = withoutSidebar ? false : window.innerWidth >= 768
  },
  { immediate: true },
)

let interval: any

function startProgress() {
  progress.value = 0

  clearInterval(interval)

  interval = setInterval(() => {
    if (progress.value < 60) {
      progress.value += 3 // rápido no começo
    } else if (progress.value < 90) {
      progress.value += 1 // lento depois
    }
  }, 100)
}

function finishProgress() {
  clearInterval(interval)

  const complete = setInterval(() => {
    progress.value += 5
    if (progress.value >= 80) {
      clearInterval(complete)
      progress.value = 0
    }
  }, 30)
}

async function initialize() {
  loading.value = true
  try {
    if (store.usuarioLogged.contaId) entrarNaConta(store.usuarioLogged.contaId) // socket IO para conectar no websocket da conta
  } finally {
    loading.value = false
  }
}

useSocketEvent('sessao:updated', async () => {
  await Promise.all([store.getDataUsuario(), store.getStatus()])
  const required = pagePermission(route.path, route.meta)
  if (required && !canPerform(store.usuarioLogged, required)) await accessRouter.replace({ name: canPerform(store.usuarioLogged, 'dashboard:visualizar') ? 'home' : 'perfil-usuario' })
})

useSocketEvent<RestaurantOrderSocketEvent>('restaurante:pedido', playNewRestaurantOrderAlert)

onMounted(() => {
  initialize()
  void printAgent.start()
  updateMetaTags()
  // Novos assinantes: dispara o tour de boas-vindas (as regras/gates ficam em maybeAutoStart).
  useTour().maybeAutoStart()
})

onUnmounted(() => printAgent.stop())
</script>

<style scoped>
/* Portais em display: contents não devem reservar uma faixa vazia. */
.page-notices:not(:has(> :not(.contents))) {
  display: none;
}

.hidden_scrollbar {
  overflow: auto;
  /* ou scroll, conforme sua necessidade */
  scrollbar-width: none;
  /* Firefox */
  -ms-overflow-style: none;
  /* IE e Edge antigo */
}
</style>
