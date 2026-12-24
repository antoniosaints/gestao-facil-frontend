<template>
  <div class="customer-profile space-y-4">
    <div v-if="loading" class="flex h-64 items-center justify-center">
      <div class="h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
    </div>

    <div v-else-if="error" class="text-center font-medium text-red-500">
      {{ error }}
      <Button type="button" variant="outline" class="ml-3" @click="carregarCliente"
        >Tentar novamente</Button
      >
    </div>

    <Tabs v-else v-model="displayTab" class="min-w-0 space-y-4">
      <Card class="customer-hero relative isolate overflow-hidden rounded-2xl">
        <svg
          viewBox="0 0 1000 180"
          preserveAspectRatio="none"
          class="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden h-full w-3/4 opacity-80 md:block"
          aria-hidden="true"
        >
          <defs>
            <linearGradient :id="heroGradientId" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stop-color="currentColor" stop-opacity="0" />
              <stop offset="0.5" stop-color="currentColor" stop-opacity="0.35" />
              <stop offset="1" stop-color="currentColor" stop-opacity="0.03" />
            </linearGradient>
          </defs>
          <path
            d="M280 180 C360 176 368 62 468 54 C550 45 597 149 697 136 C797 123 798 8 885 0 H1000 V180 Z"
            :fill="`url(#${heroGradientId})`"
          />
          <path
            d="M280 180 C360 176 368 62 468 54 C550 45 597 149 697 136 C797 123 798 8 885 0 M470 180 C543 130 563 20 674 0"
            fill="none"
            stroke="currentColor"
            stroke-opacity="0.5"
            stroke-width="1"
          />
        </svg>
        <CardHeader
          class="flex flex-col gap-4 space-y-0 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
        >
          <div class="flex min-w-0 items-center gap-4 sm:gap-5">
            <Avatar
              class="customer-avatar h-16 w-16 shrink-0 rounded-2xl sm:h-[4.75rem] sm:w-[4.75rem]"
            >
              <AvatarFallback
                class="grid h-full w-full place-items-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground"
                >{{ initials(stats?.cliente?.nome) }}</AvatarFallback
              >
            </Avatar>
            <div class="min-w-0">
              <CardTitle
                class="break-words text-2xl font-bold leading-tight tracking-tight sm:text-[1.75rem]"
                >{{ stats?.cliente?.nome }}</CardTitle
              >
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="secondary" class="uppercase">{{ stats?.cliente?.tipo }}</Badge>
                <Badge
                  variant="outline"
                  class="gap-1 uppercase"
                  :class="
                    isClienteAtivo
                      ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400'
                      : 'border-muted-foreground/30 text-muted-foreground'
                  "
                >
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    :class="isClienteAtivo ? 'bg-emerald-500' : 'bg-muted-foreground'"
                  ></span>
                  {{ clienteStatus }}
                </Badge>
              </div>
              <p class="mt-1 text-xs text-muted-foreground">
                {{ stats?.cliente?.Uid || `Cliente #${clienteId}` }}
              </p>
              <div class="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Phone class="h-3.5 w-3.5 shrink-0" />
                <span class="truncate">{{ contatoPrincipal || 'Sem telefone cadastrado' }}</span>
              </div>
            </div>
          </div>

          <div class="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
            <Button
              type="button"
              variant="outline"
              class="gap-2 bg-background/70"
              @click="$router.push({ name: 'clientes-tabela' })"
            >
              <ChevronLeft class="h-4 w-4" />
              Voltar
            </Button>
            <Button
              v-if="podeIniciarAtendimento"
              type="button"
              variant="outline"
              class="gap-2 border-emerald-500/40 bg-emerald-500/5 text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-400"
              @click="iniciarAtendimento"
            >
              <Headset class="h-4 w-4" />
              Atender
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              class="bg-background/70"
              aria-label="Atualizar dados do cliente"
              title="Atualizar dados do cliente e a aba atual"
              :disabled="refreshing"
              @click="refreshClienteDetalhes"
            >
              <RefreshCcw class="h-4 w-4" :class="{ 'motion-safe:animate-spin': refreshing }" />
            </Button>
            <Button type="button" class="gap-2 text-white" @click="openReminderModal()">
              <MessageCircleMore class="h-4 w-4" />
              Enviar lembrete
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  :disabled="clienteActionLoading"
                  aria-label="Mais ações do cliente"
                >
                  <MoreVertical class="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" class="w-48">
                <DropdownMenuItem @select="editarCliente">
                  <Pencil class="h-4 w-4" />
                  Editar cadastro
                </DropdownMenuItem>
                <DropdownMenuItem @select="alternarStatusCliente">
                  <component :is="isClienteAtivo ? PowerOff : Power" class="h-4 w-4" />
                  {{ isClienteAtivo ? 'Desativar cliente' : 'Ativar cliente' }}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem class="text-red-600 focus:text-red-700" @select="excluirCliente">
                  <Trash2 class="h-4 w-4" />
                  Excluir cliente
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <div
          class="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-border/60 px-4 py-3 sm:px-5"
        >
          <div class="max-w-full overflow-x-auto overflow-y-hidden pb-1">
            <TabsList
              aria-label="Detalhes do cliente"
              class="flex h-auto w-max min-w-max max-w-none flex-row gap-1 overflow-visible rounded-md border p-1"
            >
              <TabsTrigger value="resumo" class="gap-2"
                ><UserRound class="h-4 w-4" />Resumo</TabsTrigger
              >
              <TabsTrigger value="cobrancas" class="gap-2"
                ><Receipt class="h-4 w-4" />Cobranças</TabsTrigger
              >
              <TabsTrigger value="lancamentos" class="gap-2"
                ><WalletCards class="h-4 w-4" />Lançamentos</TabsTrigger
              >
              <TabsTrigger value="vendas" class="gap-2"
                ><ShoppingCartIcon class="h-4 w-4" />Vendas</TabsTrigger
              >
              <TabsTrigger value="ordens" class="gap-2"
                ><WrenchIcon class="h-4 w-4" />Ordens</TabsTrigger
              >
            </TabsList>
          </div>
          <div ref="listingActionsTarget" class="hidden min-w-0 max-w-full md:block" />
        </div>
      </Card>

      <div class="grid min-w-0 grid-cols-1 items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_300px]">
        <div class="min-w-0 space-y-4">
          <div
            class="customer-quick-actions flex flex-wrap items-center gap-2"
            aria-label="Criar para este cliente"
          >
            <Button
              v-if="podeCriar('financeiro')"
              type="button"
              variant="outline"
              @click="criarRegistro('lancamentos')"
              ><WalletCards class="h-4 w-4" />Novo lançamento</Button
            >
            <Button v-if="podeCriar('vendas')" type="button" @click="criarRegistro('vendas')"
              ><ShoppingCartIcon class="h-4 w-4" />Nova venda</Button
            >
            <Button
              v-if="podeCriar('servicos')"
              type="button"
              variant="outline"
              @click="criarRegistro('ordens')"
              ><WrenchIcon class="h-4 w-4" />Nova ordem de serviço</Button
            >

            <Button
              v-if="
                isModuleActive('financeiro', storeUi) && storeUi.permissoes.financeiro.visualizar
              "
              type="button"
              variant="outline"
              @click="cobrancaPeriodoOpen = true"
              ><Receipt class="h-4 w-4" />Cobrar / exportar período</Button
            >
          </div>

          <TabsContent value="resumo" class="mt-0 space-y-3 sm:space-y-4">
            <ClienteFinanceiroResumo
              :financeiro="stats?.financeiro"
              :score="stats?.score"
              @ver-lancamentos="displayTab = 'lancamentos'"
            />
          </TabsContent>

          <div v-if="displayTab !== 'resumo'" class="min-w-0">
            <component
              :is="listingComponents[displayTab]"
              ref="activeListing"
              :key="`${clienteId}:${displayTab}`"
              :cliente-id="clienteId"
              :actions-target="listingActionsTarget"
            />
          </div>
        </div>
        <ClientePerfilSidebar
          :cliente="stats?.cliente"
          :vendas="stats?.vendas"
          :compras="stats?.compras"
          :ordens="stats?.os"
          :financeiro="stats?.financeiro"
          @editar="editarCliente"
        />
      </div>
    </Tabs>

    <ModalView
      v-model:open="reminderOpen"
      title="Enviar mensagem ao cliente"
      description="Escolha o conteúdo, confira o destinatário e selecione a instância de envio."
      size="lg"
    >
      <form class="space-y-5 px-2 pb-4 sm:px-4" @submit.prevent="sendReminder">
        <div class="grid gap-2">
          <label class="text-sm font-medium">Tipo de envio</label>
          <Select v-model="reminderForm.tipo"
            ><SelectTrigger aria-label="Tipo de envio"
              ><SelectValue placeholder="Selecione o tipo" /></SelectTrigger
            ><SelectContent
              ><SelectItem value="COBRANCA">Lembrete de cobrança</SelectItem
              ><SelectItem value="LANCAMENTO">Pendência de lançamento</SelectItem
              ><SelectItem value="MENSAGEM">Mensagem avulsa</SelectItem
              ><SelectItem value="ORCAMENTO_VENDA">Orçamento de venda</SelectItem
              ><SelectItem value="COMPROVANTE_VENDA"
                >Comprovante de venda</SelectItem
              ></SelectContent
            ></Select
          >
        </div>

        <p v-if="reminderOptionsLoading" class="text-xs text-muted-foreground">
          Carregando registros do cliente...
        </p>

        <div v-if="reminderForm.tipo === 'COBRANCA'" class="grid gap-2">
          <label class="text-sm font-medium">Cobrança</label>
          <Select
            :model-value="reminderForm.cobrancaId?.toString()"
            @update:model-value="reminderForm.cobrancaId = $event ? Number($event) : null"
            ><SelectTrigger aria-label="Cobrança"
              ><SelectValue placeholder="Selecione uma cobrança" /></SelectTrigger
            ><SelectContent
              ><SelectItem
                v-for="cobranca in reminderOptions.cobrancas"
                :key="cobranca.id"
                :value="String(cobranca.id)"
                >{{ cobranca.Uid || cobranca.idCobranca }} -
                {{ formatCurrency(cobranca.valor) }}</SelectItem
              ></SelectContent
            ></Select
          >
        </div>

        <div v-if="reminderForm.tipo === 'LANCAMENTO'" class="grid gap-2">
          <label class="text-sm font-medium">Lançamento (receitas pendentes)</label>
          <Select
            :model-value="reminderForm.lancamentoId?.toString()"
            @update:model-value="reminderForm.lancamentoId = $event ? Number($event) : null"
            ><SelectTrigger aria-label="Lançamento"
              ><SelectValue placeholder="Selecione um lançamento" /></SelectTrigger
            ><SelectContent
              ><SelectItem
                v-for="lancamento in reminderOptions.lancamentos"
                :key="lancamento.id"
                :value="String(lancamento.id)"
                >{{ lancamento.descricao }} -
                {{ formatCurrency(lancamento.valorTotal) }}</SelectItem
              ></SelectContent
            ></Select
          >
          <p
            v-if="!reminderOptionsLoading && !reminderOptions.lancamentos.length"
            class="text-xs text-muted-foreground"
          >
            Nenhuma receita pendente encontrada para este cliente.
          </p>
        </div>

        <div
          v-if="['ORCAMENTO_VENDA', 'COMPROVANTE_VENDA'].includes(reminderForm.tipo)"
          class="grid gap-2"
        >
          <label class="text-sm font-medium">Venda</label>
          <Select
            :model-value="reminderForm.vendaId?.toString()"
            @update:model-value="reminderForm.vendaId = $event ? Number($event) : null"
            ><SelectTrigger aria-label="Venda"
              ><SelectValue placeholder="Selecione uma venda" /></SelectTrigger
            ><SelectContent
              ><SelectItem
                v-for="venda in reminderOptions.vendas"
                :key="venda.id"
                :value="String(venda.id)"
                >{{ venda.Uid }} - {{ formatCurrency(totalVenda(venda)) }}</SelectItem
              ></SelectContent
            ></Select
          >
        </div>

        <div v-if="reminderForm.tipo === 'MENSAGEM'" class="grid gap-2">
          <label class="text-sm font-medium">Mensagem</label>
          <Textarea
            v-model="reminderForm.mensagem"
            rows="5"
            placeholder="Digite a mensagem para o cliente"
          />
        </div>

        <div class="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
          Destino: {{ contatoPrincipal || 'cliente sem telefone/WhatsApp cadastrado' }}
        </div>

        <WhatsAppInstanceSelect
          v-model="reminderForm.instanciaId"
          :instances="senderInstances"
          :module-active="whatsappActive"
          :loading="whatsappContextLoading"
          :disabled="sendingReminder"
          @refresh="refreshWhatsAppInstances"
        />
        <p v-if="!contatoPrincipal" class="text-sm text-destructive" role="alert">
          Adicione um telefone ao cadastro do cliente antes de enviar.
        </p>
        <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            :disabled="sendingReminder"
            @click="reminderOpen = false"
            >Cancelar</Button
          >
          <Button type="submit" class="text-white" :disabled="!canSendReminder">
            <Send class="h-4 w-4" />
            Enviar
          </Button>
        </div>
      </form>
    </ModalView>

    <MobileBottomBar v-if="displayTab === 'resumo'">
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="$router.push({ name: 'clientes-tabela' })"
      >
        <ChevronLeft class="h-5 w-5" />
        <span class="text-xs">Voltar</span>
      </button>
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="editarCliente"
      >
        <Pencil class="h-5 w-5" />
        <span class="text-xs">Editar</span>
      </button>
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="openReminderModal()"
      >
        <MessageCircleMore class="h-5 w-5" />
        <span class="text-xs">Lembrete</span>
      </button>
      <button
        type="button"
        class="flex flex-col items-center text-gray-700 transition hover:text-primary dark:text-gray-300"
        @click="refreshClienteDetalhes"
      >
        <RefreshCcw class="h-5 w-5" />
        <span class="text-xs">Atualizar</span>
      </button>
    </MobileBottomBar>
    <ClientesModal />
    <ClienteCobrancaPeriodo
      :key="clienteId"
      v-model:open="cobrancaPeriodoOpen"
      :cliente-id="clienteId"
      :cliente-nome="stats?.cliente?.nome"
      :can-generate="podeCriar('financeiro') && storeUi.canCreateCharge"
      @generated="refreshClienteDetalhes"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, useId, watch } from 'vue'
import ClienteFinanceiroResumo from './partials/ClienteFinanceiroResumo.vue'
import ClientePerfilSidebar from './partials/ClientePerfilSidebar.vue'
import ClienteCobrancaPeriodo from './partials/ClienteCobrancaPeriodo.vue'
import { isModuleActive } from '@/layouts/moduleAccess'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import {
  ClienteRepository,
  type ClienteDetalhesTab,
  type ClienteWhatsappPayload,
} from '@/repositories/cliente-repository'
import ClientesModal from '@/pages/clientes/modais/ClientesModal.vue'
import { useConfirm } from '@/composables/useConfirm'
import { useClientesStore } from '@/stores/clientes/useClientes'
import { useUiStore } from '@/stores/ui/uiStore'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { useVendasStore } from '@/stores/vendas/useVenda'
import { useOrdemServicoStore } from '@/stores/servicos/useOrdensServicos'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import ModalView from '@/components/formulario/ModalView.vue'
import MobileBottomBar from '@/components/mobile/MobileBottomBar.vue'
import WhatsAppInstanceSelect from './partials/WhatsAppInstanceSelect.vue'
import { formatCurrencyBR as formatCurrency } from '@/utils/formatters'
import {
  ChevronLeft,
  Headset,
  MessageCircleMore,
  MoreVertical,
  Phone,
  Pencil,
  Power,
  PowerOff,
  Receipt,
  RefreshCcw,
  Send,
  ShoppingCart as ShoppingCartIcon,
  Trash2,
  UserRound,
  WalletCards,
  Wrench as WrenchIcon,
} from 'lucide-vue-next'

type ReminderType = ClienteWhatsappPayload['tipo']

const route = useRoute()
const router = useRouter()
const toast = useToast()
const confirm = useConfirm()
const storeCliente = useClientesStore()
const storeUi = useUiStore()
const heroGradientId = `customer-hero-${useId()}`
const loading = ref(true)
const refreshing = ref(false)
const listingActionsTarget = ref<HTMLElement | null>(null)
const sendingReminder = ref(false)
const clienteActionLoading = ref(false)
const error = ref('')
const stats = ref<any>(null)
const displayTab = ref<'resumo' | ClienteDetalhesTab>('resumo')
const activeListing = ref<{ openSave?: () => void } | null>(null)
const pendingCreate = ref<ClienteDetalhesTab | null>(null)
function podeCriar(modulo: 'financeiro' | 'vendas' | 'servicos') {
  return isModuleActive(modulo, storeUi) && storeUi.permissoes[modulo].criar
}
function criarRegistro(tab: 'lancamentos' | 'vendas' | 'ordens') {
  const modulo = tab === 'lancamentos' ? 'financeiro' : tab === 'ordens' ? 'servicos' : 'vendas'
  if (!podeCriar(modulo)) return
  pendingCreate.value = tab
  if (displayTab.value === tab && activeListing.value?.openSave) abrirFormularioPendente()
  else displayTab.value = tab
}
function abrirFormularioPendente() {
  if (pendingCreate.value === displayTab.value && activeListing.value?.openSave) {
    activeListing.value.openSave()
    pendingCreate.value = null
  }
}
watch(activeListing, abrirFormularioPendente, { flush: 'post' })
watch(displayTab, (tab) => {
  if (pendingCreate.value !== tab) pendingCreate.value = null
})
const reminderOpen = ref(false)
const cobrancaPeriodoOpen = ref(false)
const whatsappContextLoading = ref(false)
const listingComponents = {
  cobrancas: defineAsyncComponent(() => import('@/pages/financeiro/cobrancas/Home.vue')),
  lancamentos: defineAsyncComponent(() => import('@/pages/financeiro/lancamentos/Home.vue')),
  vendas: defineAsyncComponent(() => import('@/pages/vendas/VendasHome.vue')),
  ordens: defineAsyncComponent(() => import('@/pages/servicos/os/Home.vue')),
}
const listingStores = {
  cobrancas: useCobrancasFinanceirasStore(),
  lancamentos: useLancamentosStore(),
  vendas: useVendasStore(),
  ordens: useOrdemServicoStore(),
}
const reminderForm = ref<{
  tipo: ReminderType
  instanciaId: number | null
  cobrancaId: number | null
  vendaId: number | null
  lancamentoId: number | null
  mensagem: string
}>({
  tipo: 'COBRANCA',
  instanciaId: null,
  cobrancaId: null,
  vendaId: null,
  lancamentoId: null,
  mensagem: '',
})
const reminderOptions = ref<{ cobrancas: any[]; vendas: any[]; lancamentos: any[] }>({
  cobrancas: [],
  vendas: [],
  lancamentos: [],
})
const reminderOptionsLoading = ref(false)
const clienteId = computed(() => Number(route.params.id))
const contatoPrincipal = computed(
  () => stats.value?.cliente?.whastapp || stats.value?.cliente?.telefone || '',
)
const podeIniciarAtendimento = computed(() => Boolean(contatoPrincipal.value))

function iniciarAtendimento() {
  if (!contatoPrincipal.value) {
    toast.warning('Cliente sem telefone/WhatsApp cadastrado.')
    return
  }
  router.push({ name: 'atendimento', query: { cliente: clienteId.value } })
}
const clienteStatus = computed(() => stats.value?.cliente?.status || 'ATIVO')
const isClienteAtivo = computed(() => clienteStatus.value === 'ATIVO')
const whatsappActive = computed(
  () => stats.value?.whatsapp?.ativo ?? storeUi.hasActiveModule('whatsapp'),
)
const senderInstances = computed<
  Array<{ id: number; nome: string; status: string; numeroConectado?: string }>
>(() => stats.value?.whatsapp?.instancias || [])
const hasConnectedSender = (id: number | null) =>
  whatsappActive.value &&
  senderInstances.value.some((instance) => instance.id === id && instance.status === 'CONECTADA')
const canSendReminder = computed(
  () =>
    Boolean(contatoPrincipal.value) &&
    hasConnectedSender(reminderForm.value.instanciaId) &&
    !sendingReminder.value &&
    !whatsappContextLoading.value,
)
function defaultSender() {
  const connected = senderInstances.value.filter((instance) => instance.status === 'CONECTADA')
  return (
    connected.find((instance) => instance.id === stats.value?.whatsapp?.instanciaPadraoId)?.id ??
    (connected.length === 1 ? connected[0].id : null)
  )
}
async function refreshWhatsAppInstances() {
  whatsappContextLoading.value = true
  try {
    await reloadClienteStats()
  } catch {
    toast.error('Não foi possível atualizar as instâncias. Tente novamente.')
  } finally {
    whatsappContextLoading.value = false
  }
}

function initials(name: string) {
  return name ? name.substring(0, 2).toUpperCase() : '??'
}

function totalVenda(venda: any) {
  return Math.max(0, Number(venda?.valor || 0) - Number(venda?.desconto || 0))
}

async function reloadClienteStats() {
  const id = clienteId.value
  const result = await ClienteRepository.getStats(id)
  if (clienteId.value === id) stats.value = result
}

function editarCliente() {
  storeCliente.openUpdate(clienteId.value)
}

async function alternarStatusCliente() {
  const nextStatus = isClienteAtivo.value ? 'INATIVO' : 'ATIVO'
  const confirmed = await confirm.confirm({
    title: `${nextStatus === 'ATIVO' ? 'Ativar' : 'Desativar'} cliente`,
    message: `Deseja ${nextStatus === 'ATIVO' ? 'ativar' : 'desativar'} este cliente?`,
    confirmText: nextStatus === 'ATIVO' ? 'Sim, ativar' : 'Sim, desativar',
    colorButton: nextStatus === 'ATIVO' ? 'success' : 'warning',
  })

  if (!confirmed) return

  try {
    clienteActionLoading.value = true
    const cliente = await ClienteRepository.get(clienteId.value)
    await ClienteRepository.update({ ...cliente.data, status: nextStatus }, clienteId.value)
    await reloadClienteStats()
    storeCliente.updateTable()
    toast.success(
      nextStatus === 'ATIVO' ? 'Cliente ativado com sucesso' : 'Cliente desativado com sucesso',
    )
  } catch (e: any) {
    toast.error(e?.response?.data?.message || 'Erro ao atualizar status do cliente')
  } finally {
    clienteActionLoading.value = false
  }
}

async function excluirCliente() {
  const confirmed = await confirm.confirm({
    title: 'Excluir cliente',
    message: 'Tem certeza que deseja excluir este cliente?',
    confirmText: 'Sim, excluir',
    colorButton: 'danger',
  })

  if (!confirmed) return

  try {
    clienteActionLoading.value = true
    await ClienteRepository.remove(clienteId.value)
    storeCliente.updateTable()
    toast.success('Cliente deletado com sucesso')
    router.push({ name: 'clientes-tabela' })
  } catch (e: any) {
    toast.error(e?.response?.data?.message || 'Erro ao deletar o cliente')
  } finally {
    clienteActionLoading.value = false
  }
}

async function refreshClienteDetalhes() {
  if (refreshing.value) return
  refreshing.value = true
  try {
    await reloadClienteStats()
    if (displayTab.value !== 'resumo') listingStores[displayTab.value].updateTable()
  } catch {
    toast.error('Não foi possível atualizar os dados do cliente. Tente novamente.')
  } finally {
    refreshing.value = false
  }
}

async function loadReminderOptions() {
  reminderOptionsLoading.value = true
  try {
    // Listas proprias do modal: independentes dos filtros e da tab ativa.
    const [cobrancas, vendas, lancamentos] = await Promise.all([
      ClienteRepository.getDetalhesOperacionais(clienteId.value, {
        tab: 'cobrancas',
        page: 1,
        limit: 30,
      }),
      ClienteRepository.getDetalhesOperacionais(clienteId.value, {
        tab: 'vendas',
        page: 1,
        limit: 30,
      }),
      ClienteRepository.getDetalhesOperacionais(clienteId.value, {
        tab: 'lancamentos',
        page: 1,
        limit: 30,
      }),
    ])

    reminderOptions.value = {
      cobrancas: cobrancas.items || [],
      vendas: vendas.items || [],
      lancamentos: (lancamentos.items || []).filter(
        (lancamento: any) => lancamento.tipo === 'RECEITA' && lancamento.status !== 'PAGO',
      ),
    }

    if (!reminderForm.value.cobrancaId) {
      reminderForm.value.cobrancaId = reminderOptions.value.cobrancas[0]?.id ?? null
    }
    if (!reminderForm.value.vendaId) {
      reminderForm.value.vendaId = reminderOptions.value.vendas[0]?.id ?? null
    }
    if (!reminderForm.value.lancamentoId) {
      reminderForm.value.lancamentoId = reminderOptions.value.lancamentos[0]?.id ?? null
    }
  } catch (e) {
    console.error(e)
    toast.error('Falha ao carregar registros do cliente para o lembrete')
  } finally {
    reminderOptionsLoading.value = false
  }
}

function openReminderModal(
  tipo: ReminderType = 'COBRANCA',
  cobrancaId?: number,
  vendaId?: number,
  lancamentoId?: number,
) {
  reminderForm.value = {
    tipo,
    instanciaId: defaultSender(),
    cobrancaId: cobrancaId ?? null,
    vendaId: vendaId ?? null,
    lancamentoId: lancamentoId ?? null,
    mensagem: '',
  }
  reminderOpen.value = true
  loadReminderOptions()
}

function buildReminderPayload(): ClienteWhatsappPayload | null {
  if (reminderForm.value.tipo === 'MENSAGEM') {
    if (!reminderForm.value.mensagem.trim()) {
      toast.error('Digite a mensagem para envio')
      return null
    }
    return { tipo: 'MENSAGEM', mensagem: reminderForm.value.mensagem }
  }

  if (reminderForm.value.tipo === 'COBRANCA') {
    if (!reminderForm.value.cobrancaId) {
      toast.error('Selecione uma cobrança')
      return null
    }
    return { tipo: 'COBRANCA', cobrancaId: reminderForm.value.cobrancaId }
  }

  if (reminderForm.value.tipo === 'LANCAMENTO') {
    if (!reminderForm.value.lancamentoId) {
      toast.error('Selecione um lançamento')
      return null
    }
    return { tipo: 'LANCAMENTO', lancamentoId: reminderForm.value.lancamentoId }
  }

  if (!reminderForm.value.vendaId) {
    toast.error('Selecione uma venda')
    return null
  }

  return {
    tipo: reminderForm.value.tipo,
    vendaId: reminderForm.value.vendaId,
  } as ClienteWhatsappPayload
}

async function sendReminder() {
  const payload = buildReminderPayload()
  if (!payload || !canSendReminder.value) return

  try {
    sendingReminder.value = true
    await ClienteRepository.enviarWhatsapp(clienteId.value, {
      ...payload,
      instanciaId: reminderForm.value.instanciaId!,
    })
    toast.success('Mensagem enviada pela instância selecionada')
    reminderOpen.value = false
  } catch (e: any) {
    toast.error(e?.response?.data?.message || 'Erro ao enviar mensagem')
  } finally {
    sendingReminder.value = false
  }
}

watch(
  () => [
    storeCliente.filters.update,
    ...Object.values(listingStores).map((store) => store.filters.update),
  ],
  () => {
    if (!loading.value) {
      reloadClienteStats().catch(() =>
        toast.error('Não foi possível atualizar o resumo do cliente.'),
      )
    }
  },
)

async function carregarCliente() {
  const id = clienteId.value
  pendingCreate.value = null
  loading.value = true
  error.value = ''
  try {
    if (!id) throw new Error('ID invalido')
    await reloadClienteStats()
  } catch (e: any) {
    console.error(e)
    error.value = 'Falha ao carregar estatisticas'
  } finally {
    if (clienteId.value === id) loading.value = false
  }
}
watch(clienteId, carregarCliente, { immediate: true })

onMounted(() => {
  storeUi.loadAppModules().catch(() => undefined)
})
</script>

<style scoped>
.customer-hero {
  border-color: hsl(var(--primary) / 0.35);
  background:
    radial-gradient(ellipse at 70% 115%, hsl(var(--primary) / 0.18), transparent 62%),
    linear-gradient(120deg, hsl(var(--card)), hsl(var(--background)));
  box-shadow: 0 8px 28px hsl(var(--primary) / 0.06);
}
.customer-hero > svg {
  color: hsl(var(--primary));
}
.customer-avatar {
  box-shadow:
    0 0 0 1px hsl(var(--primary) / 0.3),
    0 0 22px hsl(var(--primary) / 0.3);
}
.customer-profile :deep(.customer-detail-card) {
  background: linear-gradient(145deg, hsl(var(--card)), hsl(var(--primary) / 0.035));
  border-color: hsl(var(--border) / 0.85);
  box-shadow: 0 8px 24px hsl(222 70% 3% / 0.06);
}
@media (max-width: 767px) {
  .customer-quick-actions :deep(button) {
    min-height: 44px;
  }
}
</style>
