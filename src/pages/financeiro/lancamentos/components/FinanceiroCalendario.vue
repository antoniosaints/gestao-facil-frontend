<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { financialDateInput, financialDateKey } from '@/utils/financialDate'
import { computed, ref, useId } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ArrowBigLeft, ArrowBigRight } from 'lucide-vue-next'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatToCapitalize } from '@/utils/formatters'

type CalendarEvent = {
  id: string
  data: string | Date
  descricao: string
  valor: number
  tipo: 'RECEITA' | 'DESPESA'
  status: 'PAGO' | 'PENDENTE' | 'ATRASADO'
  ignorado?: boolean
  subtitulo?: string
  payload?: unknown
}

const props = defineProps<{
  eventos: CalendarEvent[]
  title: string
  description?: string
}>()

const emit = defineEmits<{
  (e: 'event-click', event: CalendarEvent): void
}>()

const visualizacao = ref<'mes' | 'semana' | 'dia'>('mes')
const isMobile = useMediaQuery('(max-width: 767px)')
const selectedDayHeadingId = useId()
const selectedDate = defineModel<Date>('selectedDate', {
  default: financialDateInput(),
})

const diasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const monthStart = computed(() => startOfMonth(selectedDate.value))
const monthEnd = computed(() => endOfMonth(selectedDate.value))
const startDate = computed(() => startOfWeek(monthStart.value, { weekStartsOn: 0 }))
const endDate = computed(() => endOfWeek(monthEnd.value, { weekStartsOn: 0 }))
const days = computed(() => eachDayOfInterval({ start: startDate.value, end: endDate.value }))

const inicioSemana = computed(() => startOfWeek(selectedDate.value, { weekStartsOn: 0 }))
const diasSemanaAtual = computed(() =>
  Array.from({ length: 7 }, (_, index) => addDays(inicioSemana.value, index)),
)
const eventosDiaSelecionado = computed(() => eventosDoDia(selectedDate.value))
const eventosPorDia = computed(() => {
  const grouped = new Map<string, CalendarEvent[]>()
  for (const evento of props.eventos) {
    const key = financialDateKey(evento.data)
    if (!key) continue
    const group = grouped.get(key) ?? []
    group.push(evento)
    grouped.set(key, group)
  }
  for (const group of grouped.values()) {
    group.sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime())
  }
  return grouped
})
const monthDays = computed(() =>
  days.value.map((date) => {
    const key = format(date, 'yyyy-MM-dd')
    const events = eventosPorDia.value.get(key) ?? []
    return {
      date,
      key,
      events,
      hasReceita: events.some((event) => event.tipo === 'RECEITA'),
      hasDespesa: events.some((event) => event.tipo === 'DESPESA'),
      label: `${format(date, "d 'de' MMMM 'de' yyyy", { locale: ptBR })}, ${events.length} ${events.length === 1 ? 'lançamento' : 'lançamentos'}`,
    }
  }),
)

function eventosDoDia(data: Date) {
  const dataStr = format(data, 'yyyy-MM-dd')
  return eventosPorDia.value.get(dataStr) ?? []
}

function navigateMonth(direction: 'prev' | 'next') {
  selectedDate.value =
    direction === 'prev' ? subMonths(selectedDate.value, 1) : addMonths(selectedDate.value, 1)
}

function navigateWeek(direction: 'prev' | 'next') {
  selectedDate.value =
    direction === 'prev' ? addDays(selectedDate.value, -7) : addDays(selectedDate.value, 7)
}

function navigateDay(direction: 'prev' | 'next') {
  selectedDate.value =
    direction === 'prev' ? subDays(selectedDate.value, 1) : addDays(selectedDate.value, 1)
}

function selectDay(dia: Date) {
  selectedDate.value = dia
  if (visualizacao.value === 'mes' && !isMobile.value) {
    visualizacao.value = 'dia'
  }
}

function getEventTone(evento: CalendarEvent) {
  if (evento.tipo === 'RECEITA') {
    return evento.status === 'PAGO'
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
      : 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300'
  }

  return evento.status === 'PAGO'
    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
    : 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
}

function getStatusTone(evento: CalendarEvent) {
  if (evento.status === 'PAGO') return 'text-blue-600 dark:text-blue-300'
  if (evento.status === 'ATRASADO') return 'text-rose-600 dark:text-rose-300'
  return 'text-amber-600 dark:text-amber-300'
}

function getStatusLabel(evento: CalendarEvent) {
  return evento.status === 'PAGO' && evento.tipo === 'RECEITA' ? 'RECEBIDO' : evento.status
}
</script>

<template>
  <Card class="finance-calendar min-w-0 rounded-2xl border bg-card shadow-sm">
    <CardHeader
      class="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between md:p-6"
    >
      <CardTitle class="text-lg font-semibold text-foreground">
        <div class="flex flex-col">
          <span>{{ title }}</span>
          <span v-if="description" class="text-sm font-normal text-muted-foreground">{{
            description
          }}</span>
        </div>
      </CardTitle>

      <Select v-model="visualizacao">
        <SelectTrigger aria-label="Visualização do calendário" class="w-full md:w-[180px]">
          <SelectValue placeholder="Visualização" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="mes">Mês</SelectItem>
          <SelectItem value="semana">Semana</SelectItem>
          <SelectItem value="dia">Dia</SelectItem>
        </SelectContent>
      </Select>
    </CardHeader>

    <CardContent class="space-y-4 px-4 pb-4 md:px-6 md:pb-6">
      <template v-if="visualizacao === 'mes'">
        <div class="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="h-11 w-11 shrink-0"
            aria-label="Mês anterior"
            @click="navigateMonth('prev')"
          >
            <ArrowBigLeft class="h-5 w-5" />
          </Button>
          <h2
            class="text-center text-sm font-semibold text-foreground md:text-base"
            aria-live="polite"
          >
            {{ formatToCapitalize(format(selectedDate, 'MMMM yyyy', { locale: ptBR })) }}
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            class="h-11 w-11 shrink-0"
            aria-label="Próximo mês"
            @click="navigateMonth('next')"
          >
            <ArrowBigRight class="h-5 w-5" />
          </Button>
        </div>

        <div
          class="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground md:text-sm"
        >
          <div v-for="diaSemana in diasSemana" :key="diaSemana">{{ diaSemana }}</div>
        </div>

        <template v-if="isMobile">
          <div
            class="calendar-month-grid grid min-w-0 grid-cols-7 gap-1"
            role="group"
            aria-label="Dias do mês"
          >
            <button
              v-for="day in monthDays"
              :key="day.key"
              type="button"
              class="calendar-month-day flex h-[60px] min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-0 py-1 text-xs transition-colors hover:border-primary/40 hover:bg-muted/40"
              :class="{
                'bg-muted/30 text-muted-foreground': !isSameMonth(day.date, selectedDate),
                'border-primary bg-primary/5': isSameDay(day.date, selectedDate),
              }"
              :aria-label="day.label"
              :aria-pressed="isSameDay(day.date, selectedDate)"
              :aria-current="isSameDay(day.date, financialDateInput()) ? 'date' : undefined"
              :data-date="day.key"
              @click="selectDay(day.date)"
            >
              <span
                class="grid h-6 w-6 place-items-center rounded-full font-semibold"
                :class="
                  isSameDay(day.date, selectedDate)
                    ? 'bg-primary text-primary-foreground'
                    : isSameDay(day.date, financialDateInput())
                      ? 'ring-1 ring-primary text-primary'
                      : ''
                "
              >
                {{ format(day.date, 'dd') }}
              </span>
              <span class="h-3 text-center" aria-hidden="true">
                <span
                  v-if="day.events.length"
                  class="text-[10px] font-medium tabular-nums text-muted-foreground"
                  >{{ day.events.length > 99 ? '99+' : day.events.length }}</span
                >
              </span>
              <span class="flex h-1 items-center gap-0.5" aria-hidden="true">
                <span v-if="day.hasReceita" class="h-1 w-1 rounded-full bg-emerald-600" />
                <span v-if="day.hasDespesa" class="h-1 w-1 rounded-full bg-rose-500" />
              </span>
            </button>
          </div>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span class="flex items-center gap-1.5"
              ><span
                class="h-1.5 w-1.5 rounded-full bg-emerald-600"
                aria-hidden="true"
              />Receitas</span
            >
            <span class="flex items-center gap-1.5"
              ><span
                class="h-1.5 w-1.5 rounded-full bg-rose-500"
                aria-hidden="true"
              />Despesas</span
            >
          </div>
          <p class="text-xs text-muted-foreground">Toque em uma data para ver os lançamentos.</p>

          <section class="min-w-0 space-y-3 border-t pt-4" :aria-labelledby="selectedDayHeadingId">
            <div>
              <h3
                :id="selectedDayHeadingId"
                class="text-sm font-semibold capitalize text-foreground"
              >
                {{ format(selectedDate, "EEEE, dd 'de' MMMM", { locale: ptBR }) }}
              </h3>
              <p class="mt-1 text-xs text-muted-foreground" role="status" aria-live="polite">
                {{ eventosDiaSelecionado.length }}
                {{ eventosDiaSelecionado.length === 1 ? 'lançamento' : 'lançamentos' }}
              </p>
            </div>
            <ul v-if="eventosDiaSelecionado.length" class="space-y-2">
              <li v-for="evento in eventosDiaSelecionado" :key="evento.id" class="min-w-0">
                <button
                  type="button"
                  class="calendar-agenda-event flex w-full min-w-0 items-center gap-3 rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
                  :aria-label="`${evento.descricao}, ${evento.tipo === 'RECEITA' ? 'receita' : 'despesa'} de ${privateCurrency(evento.valor)}, ${getStatusLabel(evento)}`"
                  @click="emit('event-click', evento)"
                >
                  <span
                    class="h-8 w-1 shrink-0 rounded-full"
                    :class="evento.tipo === 'RECEITA' ? 'bg-emerald-600' : 'bg-rose-500'"
                    aria-hidden="true"
                  />
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-sm font-medium text-foreground">{{
                      evento.descricao
                    }}</span>
                    <span
                      v-if="evento.subtitulo"
                      class="mt-1 block truncate text-xs text-muted-foreground"
                      >{{ evento.subtitulo }}</span
                    >
                  </span>
                  <span class="shrink-0 text-right">
                    <span
                      class="block whitespace-nowrap text-sm font-semibold"
                      :class="[
                        evento.tipo === 'RECEITA'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400',
                        evento.ignorado && 'line-through opacity-70',
                      ]"
                      >{{ evento.tipo === 'RECEITA' ? '+' : '−' }}{{ privateCurrency(evento.valor) }}</span
                    >
                    <span
                      class="mt-1 block text-[10px] font-medium"
                      :class="getStatusTone(evento)"
                      >{{ getStatusLabel(evento) }}</span
                    >
                  </span>
                </button>
              </li>
            </ul>
            <p
              v-else
              class="rounded-lg border border-dashed bg-muted/20 px-3 py-5 text-center text-sm text-muted-foreground"
            >
              Sem lançamentos neste dia.
            </p>
          </section>
        </template>

        <div v-else class="grid grid-cols-7 gap-2 text-xs">
          <div
            v-for="day in monthDays"
            :key="day.key"
            class="min-h-[110px] min-w-0 cursor-pointer rounded-xl border p-2 text-left transition hover:border-primary/40 hover:bg-muted/40 focus-within:border-primary"
            :class="{
              'bg-muted/30': !isSameMonth(day.date, selectedDate),
              'border-primary bg-primary/5': isSameDay(day.date, financialDateInput()),
            }"
            @click.self="selectDay(day.date)"
          >
            <button
              type="button"
              class="mb-2 flex w-full items-center justify-between rounded-sm text-left"
              :aria-label="day.label"
              @click="selectDay(day.date)"
            >
              <span class="font-semibold text-foreground">{{ format(day.date, 'dd') }}</span>
              <span class="text-[10px] text-muted-foreground">{{ day.events.length }}</span>
            </button>

            <div class="space-y-1">
              <button
                v-for="evento in day.events.slice(0, 3)"
                :key="evento.id"
                type="button"
                class="w-full min-w-0 rounded-md px-2 py-1 text-left text-[10px] transition hover:opacity-90"
                :class="getEventTone(evento)"
                @click.stop="emit('event-click', evento)"
              >
                <div class="truncate font-medium">{{ evento.descricao }}</div>
                <div class="flex flex-wrap items-center justify-between gap-1">
                  <span
                    class="truncate"
                    :class="evento.ignorado ? 'line-through opacity-70' : ''"
                    >{{ privateCurrency(evento.valor) }}</span
                  >
                  <span :class="getStatusTone(evento)">{{ evento.status }}</span>
                </div>
              </button>

              <div v-if="day.events.length > 3" class="px-1 text-[10px] text-muted-foreground">
                + {{ day.events.length - 3 }} lançamento(s)
              </div>
            </div>
          </div>
        </div>
      </template>

      <template v-else-if="visualizacao === 'semana'">
        <div class="flex items-center justify-between">
          <button type="button" @click="navigateWeek('prev')">
            <ArrowBigLeft class="h-5 w-5" />
          </button>
          <h2 class="text-center font-semibold text-foreground">
            {{ format(inicioSemana, 'dd/MM/yyyy') }} até
            {{ format(addDays(inicioSemana, 6), 'dd/MM/yyyy') }}
          </h2>
          <button type="button" @click="navigateWeek('next')">
            <ArrowBigRight class="h-5 w-5" />
          </button>
        </div>

        <div class="grid grid-cols-1 gap-2 lg:grid-cols-7">
          <div
            v-for="dia in diasSemanaAtual"
            :key="dia.toISOString()"
            class="space-y-2 rounded-xl border p-3"
            :class="{ 'border-primary bg-primary/5': isSameDay(dia, selectedDate) }"
          >
            <button type="button" class="w-full text-left" @click="selectedDate = dia">
              <p class="text-sm font-semibold capitalize text-foreground">
                {{ formatToCapitalize(format(dia, 'EEE', { locale: ptBR })) }}
              </p>
              <p class="text-xs text-muted-foreground">{{ format(dia, 'dd/MM/yyyy') }}</p>
            </button>

            <div v-if="eventosDoDia(dia).length" class="space-y-2">
              <button
                v-for="evento in eventosDoDia(dia)"
                :key="evento.id"
                type="button"
                class="w-full rounded-lg px-2 py-2 text-left text-xs transition hover:opacity-90"
                :class="getEventTone(evento)"
                @click="emit('event-click', evento)"
              >
                <div class="font-medium">{{ evento.descricao }}</div>
                <div class="mt-1 flex items-center justify-between gap-2">
                  <span
                    class="truncate"
                    :class="evento.ignorado ? 'line-through opacity-70' : ''"
                    >{{ privateCurrency(evento.valor) }}</span
                  >
                  <span :class="getStatusTone(evento)">{{ evento.status }}</span>
                </div>
              </button>
            </div>

            <div v-else class="rounded-lg bg-muted/40 px-2 py-3 text-xs text-muted-foreground">
              Sem lançamentos
            </div>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="flex items-center justify-between">
          <button type="button" @click="navigateDay('prev')">
            <ArrowBigLeft class="h-5 w-5" />
          </button>
          <div class="text-center">
            <p class="text-sm font-medium capitalize text-muted-foreground">
              {{ formatToCapitalize(format(selectedDate, 'EEEE', { locale: ptBR })) }}
            </p>
            <h2 class="font-semibold text-foreground">{{ format(selectedDate, 'dd/MM/yyyy') }}</h2>
          </div>
          <button type="button" @click="navigateDay('next')">
            <ArrowBigRight class="h-5 w-5" />
          </button>
        </div>

        <div v-if="eventosDiaSelecionado.length" class="space-y-3">
          <button
            v-for="evento in eventosDiaSelecionado"
            :key="evento.id"
            type="button"
            class="w-full rounded-xl border p-3 text-left transition hover:border-primary/40 hover:bg-muted/40"
            @click="emit('event-click', evento)"
          >
            <div class="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
              <div class="min-w-0">
                <p class="truncate font-semibold text-foreground">{{ evento.descricao }}</p>
                <p class="truncate text-xs text-muted-foreground">
                  {{ evento.subtitulo || 'Sem observações adicionais' }}
                </p>
              </div>
              <div class="text-left md:text-right">
                <p
                  class="text-sm font-semibold"
                  :class="[
                    evento.tipo === 'RECEITA' ? 'text-emerald-600' : 'text-rose-600',
                    evento.ignorado && 'line-through opacity-70',
                  ]"
                >
                  {{ evento.tipo === 'RECEITA' ? '+' : '-' }}{{ privateCurrency(evento.valor) }}
                </p>
                <p class="text-xs" :class="getStatusTone(evento)">{{ evento.status }}</p>
              </div>
            </div>
          </button>
        </div>

        <div
          v-else
          class="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground"
        >
          Nenhum lançamento encontrado para o dia selecionado.
        </div>
      </template>
    </CardContent>
  </Card>
</template>

<style scoped>
.calendar-month-day {
  min-width: 0;
}
.calendar-agenda-event {
  min-width: 0;
}
</style>
