<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { AppTooltip } from '@/components/ui/tooltip'
import EntityLink from '@/components/navigation/EntityLink.vue'
import { computed, ref, watch } from 'vue'
import { addDays, format } from 'date-fns'
import { useToast } from 'vue-toastification'
import { useConfirm } from '@/composables/useConfirm'
import ModalView from '@/components/formulario/ModalView.vue'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import ItensOrdemLista from './ItensOrdemLista.vue'
import ExportOsPdfDialog from './ExportOsPdfDialog.vue'
import { OrdensServicoRepository } from '@/repositories/os-repository'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { useOrdemServicoStore } from '@/stores/servicos/useOrdensServicos'
import { useUiStore } from '@/stores/ui/uiStore'

import {
  BadgeCheck,
  CircleAlert,
  CircleDollarSign,
  Clock3,
  Copy,
  FileArchive,
  ReceiptText,
  FileClock,
  FileText,
  Inbox,
  LoaderCircle,
  Mail,
  MessageCircleMore,
  MoreVertical,
  Package,
  PenLine,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Wrench,
} from 'lucide-vue-next'

type BadgeColor =
  | 'cyan'
  | 'yellow'
  | 'gray'
  | 'violet'
  | 'purple'
  | 'green'
  | 'emerald'
  | 'orange'
  | 'red'
  | 'blue'

const store = useOrdemServicoStore()
const storeCobranca = useCobrancasFinanceirasStore()
const uiStore = useUiStore()
const toast = useToast()
const confirm = useConfirm()

const activeTab = ref('geral')
const novaMensagem = ref('')
const sendingMessage = ref(false)
const exportDialogOpen = ref(false)

const ordem = computed(() => store.ordemDetalhe ?? null)
// Cobrança PIX vinculada com copia e cola disponível (ex.: Mercado Pago),
// preferindo uma pendente. Habilita o "Exportar PDF + cobrança".
const cobrancaPix = computed(() => {
  const lista = ordem.value?.CobrancasFinanceiras ?? []
  const comCopiaCola = lista.filter((c) => !!c.pixCopiaCola)
  return comCopiaCola.find((c) => c.status === 'PENDENTE') ?? comCopiaCola[0] ?? null
})
const itens = computed(() => ordem.value?.ItensOrdensServico ?? [])
const produtos = computed(() => itens.value.filter((item) => item.tipo === 'PRODUTO'))
const servicos = computed(() => itens.value.filter((item) => item.tipo === 'SERVICO'))
const combos = computed(() => ordem.value?.ComboSaidas ?? [])
const mensagens = computed(() => ordem.value?.MensagensInteracoesOrdemServico ?? [])
const cobrancas = computed(() => ordem.value?.CobrancasFinanceiras ?? [])

const subtotal = computed(() =>
  itens.value.reduce(
    (total, item) => total + Number(item.valor || 0) * Number(item.quantidade || 0),
    0,
  ),
)
const desconto = computed(() => Number(ordem.value?.desconto ?? 0))
const totalFinal = computed(() => subtotal.value - desconto.value)
const quantidadeItens = computed(() =>
  itens.value.reduce((total, item) => total + Number(item.quantidade || 0), 0),
)
const quantidadeProdutos = computed(() =>
  produtos.value.reduce((total, item) => total + Number(item.quantidade || 0), 0),
)
const quantidadeServicos = computed(() =>
  servicos.value.reduce((total, item) => total + Number(item.quantidade || 0), 0),
)
const statusMeta = computed(() => getStatusMeta(ordem.value?.status))

const garantiaLabel = computed(() => {
  if (!ordem.value?.garantia) return 'Não informada'

  const dias = Number(ordem.value.garantia)
  if (!dias) return 'Não informada'

  const dataBase = new Date(ordem.value.data)
  if (Number.isNaN(dataBase.getTime())) return `${dias} dia(s)`

  return `${dias} dia(s) • até ${format(addDays(dataBase, dias), 'dd/MM/yyyy')}`
})

function formatDateSafe(value?: string | Date | null, pattern: string = 'dd/MM/yyyy') {
  if (!value) return '—'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  return format(date, pattern)
}

function getStatusMeta(status?: string) {
  switch (status) {
    case 'ABERTA':
      return { label: 'Aberta', color: 'cyan' as BadgeColor, icon: FileClock }
    case 'ORCAMENTO':
      return { label: 'Orçamento', color: 'gray' as BadgeColor, icon: FileText }
    case 'APROVADA':
      return { label: 'Aprovada', color: 'purple' as BadgeColor, icon: BadgeCheck }
    case 'ANDAMENTO':
      return { label: 'Em andamento', color: 'blue' as BadgeColor, icon: Wrench }
    case 'FATURADA':
      return { label: 'Faturada', color: 'emerald' as BadgeColor, icon: CircleDollarSign }
    case 'CANCELADA':
      return { label: 'Cancelada', color: 'red' as BadgeColor, icon: CircleAlert }
    default:
      return { label: status || 'Sem status', color: 'gray' as BadgeColor, icon: FileText }
  }
}

function getMessageTypeMeta(tipo?: string) {
  if (tipo === 'ABERTURA') {
    return {
      label: 'Abertura',
      color: 'cyan' as BadgeColor,
      icon: FileClock,
      containerClass: 'border-cyan-200 bg-cyan-50 dark:border-cyan-900/70 dark:bg-cyan-950/30',
    }
  }

  if (tipo === 'ENCERRAMENTO') {
    return {
      label: 'Encerramento',
      color: 'emerald' as BadgeColor,
      icon: BadgeCheck,
      containerClass:
        'border-emerald-200 bg-emerald-50 dark:border-emerald-900/70 dark:bg-emerald-950/30',
    }
  }

  return {
    label: 'Mensagem',
    color: 'blue' as BadgeColor,
    icon: MessageCircleMore,
    containerClass: 'border-blue-200 bg-blue-50 dark:border-blue-900/70 dark:bg-blue-950/20',
  }
}

function getInitials(nome?: string | null) {
  if (!nome) return 'OS'

  return nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

const abas = computed(() => [
  { value: 'geral', label: 'Geral', count: null },
  { value: 'itens', label: 'Itens', count: quantidadeItens.value },
  { value: 'mensagens', label: 'Mensagens', count: mensagens.value.length },
  { value: 'financeiro', label: 'Financeiro', count: null },
])

async function copiarId() {
  if (!ordem.value) return
  try {
    await navigator.clipboard.writeText(String(ordem.value.Uid || ordem.value.id))
    toast.success('ID da OS copiado.')
  } catch {
    toast.error('Não foi possível copiar o ID da OS.')
  }
}

async function enviarMensagem() {
  const mensagem = novaMensagem.value.trim()
  const ordemId = ordem.value?.id

  if (!mensagem || !ordemId || sendingMessage.value) return

  try {
    sendingMessage.value = true
    await OrdensServicoRepository.addMensagem(ordemId, mensagem)
    novaMensagem.value = ''
    await store.reloadDetalhes()
    activeTab.value = 'mensagens'
    toast.success('Mensagem enviada com sucesso.')
  } catch (error: any) {
    console.log(error)
    toast.error(error.response?.data?.message || 'Erro ao enviar mensagem para a OS.')
  } finally {
    sendingMessage.value = false
  }
}

async function editarOrdem() {
  if (!ordem.value?.id) return
  const id = ordem.value.id
  store.openModalDetalheOs = false
  await store.openUpdate(id)
}

function abrirFaturamento() {
  if (!ordem.value?.id) return
  store.idMutation = ordem.value.id
  store.openModalFaturar = true
}

function abrirCobranca() {
  if (!ordem.value?.id) return
  storeCobranca.openSave({
    id: ordem.value.id,
    tipo: 'os',
    valor: totalFinal.value,
  })
}

async function estornarFaturamento() {
  if (!ordem.value?.id) return

  const ok = await confirm.confirm({
    variant: 'alert-dialog',
    title: 'Estornar faturamento',
    message: 'Tem certeza que deseja estornar o faturamento desta OS?',
    confirmText: 'Sim, estornar',
  })

  if (!ok) return

  try {
    await OrdensServicoRepository.estornar(ordem.value.id)
    toast.success('OS estornada com sucesso.')
    await store.reloadDetalhes()
    store.updateTable()
  } catch (error: any) {
    console.log(error)
    toast.error(error.response?.data?.message || 'Erro ao estornar o faturamento da OS.')
  }
}

function handleComposerKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault()
    void enviarMensagem()
  }
}

watch(
  () => store.openModalDetalheOs,
  (isOpen) => {
    if (isOpen) {
      activeTab.value = 'geral'
      return
    }

    novaMensagem.value = ''
    sendingMessage.value = false
    exportDialogOpen.value = false
  },
)

watch(
  () => ordem.value?.id,
  () => {
    novaMensagem.value = ''
    activeTab.value = 'geral'
  },
)

watch(
  () => storeCobranca.filters.update,
  () => {
    if (store.openModalDetalheOs) {
      void store.reloadDetalhes()
    }
  },
)
</script>

<template>
  <ModalView
    v-model:open="store.openModalDetalheOs"
    size="3xl"
    title="Detalhes da OS"
    content-class="gap-0"
    header-class="shrink-0 px-4 pt-5 text-left sm:px-6"
    body-class="overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
  >
    <template #title>
      <span class="flex flex-wrap items-center gap-2 text-lg font-semibold">
        Detalhes da OS
        <BadgeCell
          v-if="ordem && !store.loadingDetalhe"
          :label="statusMeta.label"
          :color="statusMeta.color"
          :icon="statusMeta.icon"
          :capitalize="false"
          size="sm"
        />
      </span>
    </template>
    <template v-if="ordem && !store.loadingDetalhe" #description>
      <span class="flex flex-wrap items-center gap-x-3 pt-1 text-xs">
        <AppTooltip text="Copiar ID da OS">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 py-1 hover:text-primary"

            @click="copiarId"
          >
            {{ ordem.Uid || ordem.id }} <Copy class="size-3.5" />
          </button>
        </AppTooltip>
        Aberta em {{ formatDateSafe(ordem.data, "dd/MM/yyyy 'às' HH:mm") }}
      </span>
    </template>
    <div v-if="store.loadingDetalhe" class="px-4 py-8 transition-all animate-pulse">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <LoaderCircle class="h-6 w-6 animate-spin" />
          </EmptyMedia>
          <EmptyTitle>Carregando detalhes da OS</EmptyTitle>
          <EmptyDescription
            >Buscando o resumo, itens e histórico mais recente da ordem.</EmptyDescription
          >
        </EmptyHeader>
      </Empty>
    </div>

    <div v-else-if="ordem" class="min-w-0 text-sm">
      <ExportOsPdfDialog
        v-if="ordem?.id && ordem?.Uid"
        v-model:open="exportDialogOpen"
        :id="ordem.id"
        :uid="ordem.Uid"
        :cobranca-id="cobrancaPix?.id ?? null"
      />

      <dl
        class="grid grid-cols-2 items-center gap-3 rounded-xl bg-muted/50 p-4 tabular-nums sm:grid-cols-[1.1fr_1.2fr_1fr]"
      >
        <div class="col-span-2 sm:col-span-1">
          <dt class="text-xs text-muted-foreground">Total final</dt>
          <dd class="break-words text-2xl font-semibold tracking-tight">
            {{ privateCurrency(totalFinal) }}
          </dd>
          <dd class="text-xs text-muted-foreground">
            {{
              desconto > 0 ? `${privateCurrency(desconto)} de desconto` : 'Sem desconto aplicado'
            }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-muted-foreground">Itens da OS</dt>
          <dd class="mt-1 font-medium">
            {{ quantidadeServicos }} {{ quantidadeServicos === 1 ? 'serviço' : 'serviços' }} ·
            {{ quantidadeProdutos }} {{ quantidadeProdutos === 1 ? 'produto' : 'produtos' }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-muted-foreground">Garantia</dt>
          <dd class="mt-1 font-medium">{{ garantiaLabel }}</dd>
        </div>
      </dl>
      <Tabs v-model="activeTab" class="min-w-0">
        <TabsList
          aria-label="Detalhes da ordem de serviço"
          class="h-12 w-full justify-between gap-1 rounded-none border-b bg-transparent p-0 sm:justify-start sm:gap-6 md:h-12"
        >
          <TabsTrigger
            v-for="aba in abas"
            :key="aba.value"
            :value="aba.value"
            class="h-full rounded-none border-b-2 border-transparent px-0 text-xs data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none sm:text-sm md:h-full"
          >
            {{ aba.label }}
            <span
              v-if="aba.count !== null"
              class="rounded-md bg-muted px-1.5 text-xs tabular-nums max-sm:sr-only"
              >{{ aba.count }}</span
            >
          </TabsTrigger>
        </TabsList>
        <TabsContent value="geral" class="mt-5 space-y-5">
          <dl class="grid gap-4 sm:grid-cols-2">
            <div class="min-w-0">
              <dt class="text-xs text-muted-foreground">Cliente</dt>
              <dd class="my-1 font-semibold">
                <EntityLink
                  kind="cliente"
                  client-tab="ordens"
                  :record-id="ordem.clienteId ?? ordem.Cliente?.id"
                  :label="ordem.Cliente?.nome || 'Cliente não informado'"
                />
              </dd>
              <dd class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span class="inline-flex items-center gap-1"
                  ><Phone class="size-3 shrink-0" />{{
                    ordem.Cliente?.telefone || 'Sem telefone'
                  }}</span
                >
                <span class="inline-flex items-center gap-1 [overflow-wrap:anywhere]"
                  ><Mail class="size-3 shrink-0" />{{ ordem.Cliente?.email || 'Sem e-mail' }}</span
                >
              </dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">Responsável</dt>
              <dd class="mt-1 break-words font-semibold">
                {{ ordem.Operador?.nome || 'Não informado' }}
              </dd>
            </div>
          </dl>
          <section class="border-t pt-4">
            <h3 class="mb-2 font-semibold">Descrição técnica</h3>
            <p
              class="whitespace-pre-wrap break-words border-l-[3px] border-primary pl-3 leading-relaxed"
            >
              {{ ordem.descricao || 'Nenhuma descrição técnica informada.' }}
            </p>
          </section>
          <section>
            <h3 class="mb-1 font-semibold">Observações do cliente</h3>
            <p
              class="whitespace-pre-wrap break-words"
              :class="{ 'text-muted-foreground': !ordem.descricaoCliente }"
            >
              {{ ordem.descricaoCliente || 'Nenhuma observação do cliente registrada.' }}
            </p>
          </section>
        </TabsContent>
        <TabsContent value="itens" class="mt-4 space-y-4">
          <p class="text-xs text-muted-foreground">
            {{ itens.length }} {{ itens.length === 1 ? 'linha' : 'linhas' }} ·
            {{ quantidadeItens }} {{ quantidadeItens === 1 ? 'unidade' : 'unidades' }}
          </p>
          <div v-if="combos.length" class="space-y-2 break-words">
            <h3 class="text-sm font-semibold">Combos utilizados</h3>
            <div
              v-for="combo in combos"
              :key="combo.id"
              class="rounded-lg border bg-background p-3"
            >
              <div class="flex justify-between gap-3">
                <span class="font-medium">{{ combo.quantidade }}x {{ combo.nomeSnapshot }}</span>
                <strong>{{ privateCurrency(Number(combo.subtotal)) }}</strong>
              </div>
              <p
                v-for="component in combo.componentes"
                :key="component.id"
                class="text-xs text-muted-foreground"
              >
                {{ component.quantidadePorCombo }}x {{ component.nomeSnapshot }}
              </p>
            </div>
          </div>
          <ItensOrdemLista
            :itens="servicos"
            titulo="Serviços"
            descricao="Execuções previstas, aprovadas ou já aplicadas nesta OS."
            :icone="ShieldCheck"
            cor-icone="text-amber-600"
            badge-label="Serviço"
            badge-color="yellow"
            vazio-texto="Esta OS não possui serviços registrados até o momento."
          />
          <ItensOrdemLista
            :itens="produtos"
            titulo="Produtos"
            descricao="Itens físicos consumidos ou reservados nesta ordem."
            :icone="Package"
            cor-icone="text-emerald-600"
            badge-label="Produto"
            badge-color="emerald"
            vazio-texto="Esta OS não possui produtos registrados até o momento."
          />
        </TabsContent>
        <TabsContent value="mensagens" class="mt-3">
          <section class="min-w-0">
            <div class="mb-3 flex items-center gap-2">
              <MessageCircleMore class="h-4 w-4 shrink-0 text-primary" />
              <div class="min-w-0">
                <h3 class="text-sm font-semibold">Histórico da OS ({{ mensagens.length }})</h3>
                <p class="hidden text-xs text-muted-foreground sm:block">
                  Abertura, interações internas e registros finais ficam concentrados aqui.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                class="ml-auto shrink-0"
                :disabled="store.loadingDetalhe"
                @click="store.reloadDetalhes()"
              >
                <RefreshCw
                  :class="['h-4 w-4', store.loadingDetalhe ? 'animate-spin' : 'text-cyan-500']"
                />
                Atualizar
              </Button>
            </div>

            <div
              role="region"
              aria-label="Histórico de mensagens"
              tabindex="0"
              class="max-h-[35dvh] overflow-y-auto rounded-lg border bg-background p-3"
            >
              <div v-if="mensagens.length" class="space-y-2">
                <div
                  v-for="(msg, index) in mensagens"
                  :key="msg.id ?? `${msg.tipo}-${index}`"
                  class="rounded-xl border px-3 py-2"
                  :class="getMessageTypeMeta(msg.tipo).containerClass"
                >
                  <div class="flex items-start gap-3">
                    <Avatar class="mt-0.5 bg-background" size="sm">
                      <AvatarFallback>{{
                        getInitials(msg.Autor?.nome || 'Sistema')
                      }}</AvatarFallback>
                    </Avatar>

                    <div class="min-w-0 flex-1 space-y-2">
                      <div
                        class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div class="min-w-0">
                          <div class="font-medium text-foreground">
                            {{ msg.Autor?.nome || 'Sistema' }}
                          </div>
                          <div
                            class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
                          >
                            <BadgeCell
                              :label="getMessageTypeMeta(msg.tipo).label"
                              :color="getMessageTypeMeta(msg.tipo).color"
                              :icon="getMessageTypeMeta(msg.tipo).icon"
                              :capitalize="false"
                              size="sm"
                            />
                            <span
                              class="inline-flex items-center gap-1 rounded-md bg-background/80 px-2 py-0.5"
                            >
                              <Clock3 class="h-3 w-3 text-violet-500" />
                              {{ formatDateSafe(msg.data, 'dd/MM/yyyy HH:mm') }}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div class="text-sm text-foreground whitespace-pre-wrap break-words">
                        {{ msg.mensagem }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-else
                class="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground"
              >
                <Inbox class="h-8 w-8 opacity-50" />
                Nenhuma mensagem registrada. Use o campo abaixo para iniciar a conversa desta ordem.
              </div>
            </div>

            <div class="mt-3 space-y-2">
              <Textarea
                v-model="novaMensagem"
                aria-label="Nova mensagem"
                rows="3"
                placeholder="Escreva uma atualização para a equipe ou um registro interno da ordem..."
                @keydown="handleComposerKeydown"
              />
              <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p class="text-xs text-muted-foreground">
                  Dica: use Ctrl/Cmd + Enter para enviar rapidamente.
                </p>
                <Button
                  type="button"
                  class="text-white"
                  :disabled="!novaMensagem.trim() || sendingMessage"
                  @click="enviarMensagem"
                >
                  <LoaderCircle v-if="sendingMessage" class="h-4 w-4 animate-spin" />
                  <Send v-else class="h-4 w-4" />
                  Enviar mensagem
                </Button>
              </div>
            </div>
          </section>
        </TabsContent>

        <TabsContent value="financeiro" class="mt-4 space-y-5">
          <section class="min-w-0">
            <div class="mb-3 flex items-center gap-2">
              <CircleDollarSign class="h-4 w-4 text-primary" />
              <h3 class="text-sm font-semibold">Resumo financeiro</h3>
            </div>
            <div class="overflow-hidden rounded-lg border">
              <div
                class="flex items-center justify-between gap-3 border-b bg-background px-3 py-2 text-sm"
              >
                <span class="text-muted-foreground">Subtotal dos itens</span>
                <span class="font-medium tabular-nums">{{ privateCurrency(subtotal) }}</span>
              </div>
              <div
                class="flex items-center justify-between gap-3 border-b bg-background px-3 py-2 text-sm"
              >
                <span class="text-muted-foreground">Desconto</span>
                <span
                  class="font-medium tabular-nums"
                  :class="desconto > 0 ? 'text-amber-600' : ''"
                >
                  {{ desconto > 0 ? '-' : '' }} {{ privateCurrency(desconto) }}
                </span>
              </div>
              <div class="flex items-center justify-between gap-3 bg-muted/40 px-3 py-2.5 text-sm">
                <span class="font-semibold">Total final</span>
                <strong class="tabular-nums">{{ privateCurrency(totalFinal) }}</strong>
              </div>
            </div>
          </section>

          <section class="min-w-0">
            <div class="mb-3 flex items-center gap-2">
              <CircleDollarSign class="h-4 w-4 text-primary" />
              <h3 class="text-sm font-semibold">Cobranças vinculadas</h3>
              <Badge variant="outline" class="ml-auto tabular-nums">{{ cobrancas.length }}</Badge>
            </div>

            <div v-if="cobrancas.length" class="grid gap-2">
              <div
                v-for="cobranca in cobrancas"
                :key="cobranca.id"
                class="flex items-start justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"
              >
                <div class="min-w-0">
                  <p class="text-sm font-semibold tabular-nums">
                    {{ privateCurrency(Number(cobranca.valor || 0)) }}
                  </p>
                  <p class="break-words text-xs text-muted-foreground">
                    {{ cobranca.gateway }} • {{ cobranca.status }}
                  </p>
                </div>
                <a
                  v-if="cobranca.externalLink"
                  :href="cobranca.externalLink"
                  target="_blank"
                  rel="noopener"
                  class="shrink-0 text-xs text-blue-600 hover:underline dark:text-blue-400"
                >
                  Abrir
                </a>
              </div>
            </div>

            <div
              v-else
              class="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground"
            >
              <Inbox class="h-8 w-8 opacity-50" />
              Nenhuma cobrança vinculada a esta OS.
            </div>

            <Button
              v-if="uiStore.canCreateCharge"
              type="button"
              variant="outline"
              size="sm"
              class="mt-3 w-full"
              @click="abrirCobranca"
            >
              <CircleDollarSign class="h-4 w-4 text-emerald-500" /> Nova cobrança
            </Button>
          </section>
        </TabsContent>
      </Tabs>
    </div>
    <div v-else class="px-4 py-8">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText class="h-5 w-5" />
          </EmptyMedia>
          <EmptyTitle>Detalhes indisponíveis</EmptyTitle>
          <EmptyDescription
            >Não foi possível carregar a ordem de serviço selecionada.</EmptyDescription
          >
        </EmptyHeader>
      </Empty>
    </div>

    <template v-if="ordem && !store.loadingDetalhe" #footer>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button type="button" variant="outline" class="px-2 text-xs sm:px-4 sm:text-sm">
              <MoreVertical class="h-4 w-4" /> Mais ações
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" class="w-64">
            <DropdownMenuItem v-if="uiStore.canCreateCharge" @click="abrirCobranca">
              <CircleDollarSign class="mr-2 h-4 w-4 text-emerald-500" /> Gerar cobrança
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem @click="exportDialogOpen = true">
              <FileArchive class="mr-2 h-4 w-4 text-blue-500" />
              Exportar PDF
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem :disabled="store.loadingDetalhe" @click="store.reloadDetalhes()">
              <RefreshCw
                :class="['mr-2 h-4 w-4', store.loadingDetalhe ? 'animate-spin' : 'text-cyan-500']"
              />
              Atualizar dados
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div class="ml-auto flex gap-2">
          <Button
            type="button"
            variant="outline"
            class="px-2 text-xs sm:px-4 sm:text-sm"
            @click="editarOrdem"
          >
            <PenLine class="hidden sm:inline" /> Editar
          </Button>
          <Button
            v-if="ordem.status !== 'FATURADA'"
            type="button"
            class="px-2 text-xs sm:px-4 sm:text-sm text-white"
            @click="abrirFaturamento"
          >
            <ReceiptText class="hidden sm:inline" /> Faturar OS
          </Button>
          <Button
            v-else
            type="button"
            class="px-2 text-xs sm:px-4 sm:text-sm bg-warning text-white hover:bg-warning/80"
            @click="estornarFaturamento"
          >
            <ReceiptText class="hidden sm:inline" /> Estornar
          </Button>
        </div>
      </div>
    </template>
  </ModalView>
</template>
