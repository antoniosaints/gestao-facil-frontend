<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import {
  BadgeCheck,
  CalendarCheck2,
  CalendarX2,
  Clock,
  ExternalLink,
  OctagonX,
  Pen,
  ShieldX,
  SquareCheckBig,
  Ticket,
  Trash,
  Undo2,
} from 'lucide-vue-next'
import { startOfDay, endOfDay } from 'date-fns'
import { POSITION, TYPE, useToast } from 'vue-toastification'
import DataTable from '@/components/tabela/DataTable.vue'
import { useTablePeriod } from '@/composables/useTablePeriod'
import { Skeleton } from '@/components/ui/skeleton'
import { AppTooltip } from '@/components/ui/tooltip'
import EntityLink from '@/components/navigation/EntityLink.vue'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ArenaReservasRepository } from '@/repositories/reservas-repository'
import { useReservaStore } from '@/stores/arena/reservaStore'
import { useUiStore } from '@/stores/ui/uiStore'
import { useConfirm } from '@/composables/useConfirm'
import { canPerform } from '@/hooks/authorize'
import { formatPrivateCurrency } from '@/utils/monetaryVisibility'
import { arenaReservationActions, type ArenaReservationAction } from '../listingPresentation'
const store = useReservaStore(),
  uiStore = useUiStore(),
  toast = useToast()
const filters = reactive({
  status: '',
  quadraId: null as string | number | null,
  inicio: startOfDay(new Date()).toISOString(),
  fim: endOfDay(new Date()).toISOString(),
  update: store.filters.update,
})
const period = useTablePeriod(filters)
const status = computed({
  get: () => filters.status || 'TODAS',
  set: (value: string) => {
    filters.status = value === 'TODAS' ? '' : value
  },
})
const labels: Record<string, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADA: 'Confirmada',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
  BLOQUEADO: 'Bloqueada',
}
watch(
  () => store.filters.update,
  (value) => {
    filters.update = value
  },
)
function clearFilters() {
  filters.status = ''
  filters.quadraId = null
  period.value = null
  filters.inicio = ''
  filters.fim = ''
}
const time = (value: string) =>
  new Date(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const statusClass = (status: string) =>
  status === 'PENDENTE'
    ? 'text-yellow-600 dark:text-yellow-400'
    : status === 'CONFIRMADA'
      ? 'text-emerald-600 dark:text-emerald-400'
      : status === 'FINALIZADA'
        ? 'text-primary'
        : status === 'CANCELADA'
          ? 'text-destructive'
          : 'text-muted-foreground'
const statusIcon = (status: string) =>
  status === 'FINALIZADA'
    ? BadgeCheck
    : status === 'CONFIRMADA'
      ? SquareCheckBig
      : status === 'PENDENTE'
        ? Clock
        : ShieldX
const columns: ColumnDef<any>[] = [
  { accessorKey: 'startAt' },
  { accessorKey: 'valor' },
  { accessorKey: 'status' },
]
function canAct(row: any, action: ArenaReservationAction) {
  const grants = Object.fromEntries(
    ['editar', 'confirmar', 'cancelar', 'excluir', 'estornar'].map((permission) => [
      permission,
      canPerform(uiStore.usuarioLogged, `arena:${permission}`),
    ]),
  )
  return arenaReservationActions(row, grants).includes(action)
}
function chargeLink(row: any): string | undefined {
  const link = row.cobrancasOnAgendamentos?.[0]?.cobranca?.externalLink
  return typeof link === 'string' && /^https?:\/\//i.test(link) ? link : undefined
}
async function deleteReserva(id: number) {
  try {
    const y = await useConfirm().confirm({
      variant: 'alert-dialog',
      title: 'Excluir reserva',
      message: 'Tem certeza que deseja excluir esta reserva?',
      confirmText: 'Sim, excluir!',
      cancelText: 'Cancelar',
    })
    if (!y) return
    const toastId = toast.info('Excluindo reserva...', {
      showCloseButtonOnHover: true,
      timeout: false,
      position: POSITION.BOTTOM_CENTER,
    })
    await ArenaReservasRepository.delete(id)
    toast.update(toastId, {
      content: 'Reserva excluida com sucesso!',
      options: {
        type: TYPE.SUCCESS,
        timeout: 2000,
      },
    })
    store.updateTable()
  } catch (error: any) {
    console.log(error)
    toast.error(error?.response?.data?.message ?? 'Erro ao deletar a reserva!')
  }
}
async function cancelarReserva(id: number) {
  try {
    const y = await useConfirm().confirm({
      title: 'Cancelar reserva',
      message: 'Tem certeza que deseja cancelar esta reserva?',
      confirmText: 'Sim, cancelar!',
      cancelText: 'Fechar',
      colorButton: 'danger',
    })
    if (!y) return
    const toastId = toast.info('Cancelando reserva...', {
      showCloseButtonOnHover: true,
      timeout: false,
      position: POSITION.BOTTOM_CENTER,
    })
    await ArenaReservasRepository.cancelar(id)
    toast.update(toastId, {
      content: 'Reserva cancelada com sucesso!',
      options: {
        type: TYPE.SUCCESS,
        timeout: 3000,
      },
    })
    store.updateTable()
  } catch (error: any) {
    console.log(error)
    toast.error(error?.response?.data?.message ?? 'Erro ao cancelar a reserva!')
  }
}
async function confirmarReserva(id: number) {
  try {
    const y = await useConfirm().confirm({
      title: 'Confirmar reserva',
      message: 'Tem certeza que deseja confirmar esta reserva?',
      confirmText: 'Sim, confirmar!',
      cancelText: 'Fechar',
      colorButton: 'success',
    })
    if (!y) return
    const toastId = toast.info('Confirmando reserva...', {
      showCloseButtonOnHover: true,
      timeout: false,
      position: POSITION.BOTTOM_CENTER,
    })
    await ArenaReservasRepository.confirmar(id)
    toast.update(toastId, {
      content: 'Reserva confirmada com sucesso!',
      options: {
        type: TYPE.SUCCESS,
        timeout: 3000,
      },
    })
    store.updateTable()
  } catch (error: any) {
    console.log(error)
    toast.error(error?.response?.data?.message ?? 'Erro ao confirmar a reserva!')
  }
}
async function finalizarReserva(id: number) {
  try {
    const y = await useConfirm().confirm({
      title: 'Finalizar reserva',
      message: 'Tem certeza que deseja finalizar esta reserva?',
      confirmText: 'Sim, finalizar!',
      cancelText: 'Fechar',
      colorButton: 'primary',
    })
    if (!y) return
    const toastId = toast.info('Finalizando reserva...', {
      showCloseButtonOnHover: true,
      timeout: false,
      position: POSITION.BOTTOM_CENTER,
    })
    await ArenaReservasRepository.finalizar(id)
    toast.update(toastId, {
      content: 'Reserva finalizada com sucesso!',
      options: {
        type: TYPE.SUCCESS,
        timeout: 3000,
      },
    })
    store.updateTable()
  } catch (error: any) {
    console.log(error)
    toast.error(error?.response?.data?.message ?? 'Erro ao finalizar a reserva!')
  }
}
async function estornarReserva(id: number) {
  try {
    const y = await useConfirm().confirm({
      variant: 'alert-dialog',
      title: 'Estornar reserva',
      message: 'Tem certeza que deseja estornar esta reserva?',
      confirmText: 'Sim, continuar!',
      cancelText: 'Fechar',
      colorButton: 'warning',
    })
    if (!y) return
    const toastId = toast.info('Estornando reserva...', {
      showCloseButtonOnHover: true,
      timeout: false,
      position: POSITION.BOTTOM_CENTER,
    })
    await ArenaReservasRepository.estornar(id)
    toast.update(toastId, {
      content: 'Reserva estornada com sucesso!',
      options: {
        type: TYPE.SUCCESS,
        timeout: 3000,
      },
    })
    store.updateTable()
  } catch (error: any) {
    console.log(error)
    toast.error(error?.response?.data?.message ?? 'Erro ao estornar a reserva!')
  }
}
</script>
<template>
  <DataTable
    :columns="columns"
    :show-column-toggle="false"
    api="/arenas/reservas/tabela"
    :filters="filters"
    :filter-reset="clearFilters"
    state-key="arena:reservas"
    record-label="reservas"
    search-placeholder="Buscar cliente, telefone ou observação…"
    empty-title="Nenhuma reserva encontrada"
    empty-description="Ajuste o período, a quadra ou o status para consultar as reservas."
  >
    <template #filters>
      <div class="w-full min-w-0 sm:w-48 sm:shrink-0">
        <Select2Ajax
          v-model="filters.quadraId"
          url="/arenas/quadras/select2"
          :allow-clear="true"
          placeholder="Todas as quadras"
        />
      </div>
      <div class="w-full min-w-0 sm:w-72 sm:shrink-0">
        <Calendarpicker v-model="period" :range="true" aria-label="Período das reservas" />
      </div>
      <Select v-model="status"
        ><SelectTrigger class="w-full sm:w-44" aria-label="Filtrar status das reservas"
          ><SelectValue /></SelectTrigger
        ><SelectContent
          ><SelectItem value="TODAS">Todos os status</SelectItem
          ><SelectItem v-for="(label, key) in labels" :key="key" :value="key">{{
            label
          }}</SelectItem></SelectContent
        ></Select
      >
    </template>
    <template #records="{ rows, loading }">
      <div
        v-if="loading"
        class="grid gap-2 md:grid-cols-2 lg:grid-cols-3"
        role="status"
        aria-label="Carregando reservas"
      >
        <Skeleton v-for="index in 3" :key="index" class="h-48 rounded-xl" />
      </div>
      <div
        v-else-if="rows.length"
        class="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3"
        role="list"
        aria-label="Reservas"
      >
        <article
          v-for="row in rows"
          :key="row.id"
          class="operation-card flex min-w-0 flex-col justify-between rounded-xl border bg-card p-4"
          role="listitem"
          :aria-label="`Reserva de ${row.Cliente?.nome || row.nomeCliente || 'cliente não informado'}`"
        >
          <div>
            <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <div class="flex min-w-0 items-center gap-1 truncate text-md font-semibold">
                <span class="truncate">
                  <component
                    :is="statusIcon(row.status)"
                    class="inline-flex size-5"
                    :class="statusClass(row.status)"
                    aria-hidden="true"
                  />
                  <EntityLink
                    kind="cliente"
                    :record-id="row.Cliente?.id ?? row.clienteId"
                    :label="row.Cliente?.nome || row.nomeCliente || 'SEM CLIENTE VINCULADO'"
                  />
                </span>
              </div>
              <div class="shrink-0 whitespace-nowrap text-sm text-green-600 dark:text-green-400">
                {{ formatPrivateCurrency(Number(row.valor || 0)) }}
              </div>
            </div>
            <div class="flex flex-wrap items-start gap-x-2 gap-y-1">
              <div class="flex min-w-0 flex-1 flex-wrap gap-x-2 gap-y-1">
                <div class="text-xs" :class="statusClass(row.status)">{{ row.status }}</div>
                <span
                  class="rounded-md bg-primary px-1 text-xs font-thin text-primary-foreground"
                  >{{ row.Quadra?.name || 'SEM QUADRA VINCULADA' }}</span
                >
              </div>
              <div class="ml-auto shrink-0 whitespace-nowrap text-xs text-muted-foreground">
                {{ new Date(row.startAt).toLocaleDateString('pt-BR') }}
              </div>
            </div>
            <div class="mt-2 flex justify-between gap-2">
              <div class="text-sm text-muted-foreground">
                {{ time(row.startAt) }} até {{ time(row.endAt) }}
              </div>
              <a
                v-if="chargeLink(row)"
                :href="chargeLink(row)"
                target="_blank"
                rel="noopener noreferrer"
                class="flex items-center gap-1 text-xs text-primary underline"
                ><ExternalLink class="inline-flex size-3" aria-hidden="true" />Cobrança</a
              >
            </div>
            <div class="break-words text-xs text-muted-foreground">
              {{ row.observacoes || 'Nenhuma observação.' }}
            </div>
          </div>
          <div class="mt-2 flex flex-wrap justify-between gap-2">
            <span
              v-if="row.status === 'FINALIZADA'"
              class="flex items-center gap-2 rounded-md bg-primary/10 px-2 py-1 text-sm text-primary"
              ><CalendarCheck2 class="inline-flex size-4" aria-hidden="true" />Reserva
              concluída</span
            >
            <span
              v-else-if="row.status === 'CANCELADA'"
              class="flex items-center gap-2 rounded-md bg-destructive/10 px-2 py-1 text-sm text-destructive"
              ><CalendarX2 class="inline-flex size-4" aria-hidden="true" />Reserva cancelada</span
            >
            <div v-else class="flex flex-wrap gap-1">
              <AppTooltip v-if="canAct(row, 'confirmar')" text="Confirmar reserva"
                ><button
                  type="button"
                  :aria-label="`Confirmar reserva #${row.id}`"
                  class="rounded-md bg-primary/10 px-2 py-1 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  @click="confirmarReserva(row.id)"
                >
                  <SquareCheckBig class="size-5" aria-hidden="true" /></button
              ></AppTooltip>
              <AppTooltip v-if="canAct(row, 'finalizar')" text="Finalizar reserva"
                ><button
                  type="button"
                  :aria-label="`Finalizar reserva #${row.id}`"
                  class="rounded-md bg-primary/10 px-2 py-1 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  @click="finalizarReserva(row.id)"
                >
                  <BadgeCheck class="size-5" aria-hidden="true" /></button
              ></AppTooltip>
              <AppTooltip v-if="canAct(row, 'cancelar')" text="Cancelar reserva"
                ><button
                  type="button"
                  :aria-label="`Cancelar reserva #${row.id}`"
                  class="rounded-md bg-destructive/10 px-2 py-1 text-sm text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  @click="cancelarReserva(row.id)"
                >
                  <OctagonX class="size-5" aria-hidden="true" /></button
              ></AppTooltip>
              <AppTooltip v-if="canAct(row, 'editar')" text="Editar reserva"
                ><button
                  type="button"
                  :aria-label="`Editar reserva #${row.id}`"
                  class="rounded-md bg-muted px-2 py-1 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  @click="store.openUpdate(row.id)"
                >
                  <Pen class="size-5" aria-hidden="true" /></button
              ></AppTooltip>
            </div>
            <div class="flex flex-wrap gap-1">
              <AppTooltip v-if="canAct(row, 'excluir')" text="Excluir reserva"
                ><button
                  type="button"
                  :aria-label="`Excluir reserva #${row.id}`"
                  class="rounded-md bg-destructive/10 px-2 py-1 text-sm text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  @click="deleteReserva(row.id)"
                >
                  <Trash class="size-5" aria-hidden="true" /></button
              ></AppTooltip>
              <AppTooltip v-if="canAct(row, 'estornar')" text="Estornar reserva"
                ><button
                  type="button"
                  :aria-label="`Estornar reserva #${row.id}`"
                  class="flex items-center gap-2 rounded-md bg-primary/10 px-2 py-1 text-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  @click="estornarReserva(row.id)"
                >
                  <Undo2 class="inline-flex size-5" aria-hidden="true" /></button
              ></AppTooltip>
            </div>
          </div>
        </article>
      </div>
      <div
        v-else
        class="flex min-h-64 flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center"
        role="status"
      >
        <Ticket class="mb-1 size-9 text-muted-foreground" aria-hidden="true" />
        <h3 class="font-semibold">Nenhuma reserva encontrada</h3>
        <p class="text-sm text-muted-foreground">
          Ajuste o período, a quadra ou o status para consultar as reservas.
        </p>
      </div>
    </template>
  </DataTable>
</template>
