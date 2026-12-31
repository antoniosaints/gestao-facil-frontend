<script setup lang="ts">
import FilterCount from '@/components/formulario/FilterCount.vue'

import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { provideFilterFeedback } from '@/composables/useFilterFeedback'

import { computed, provide, ref } from 'vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectGroup,
} from '@/components/ui/select'
import type { ArenaAgendamentos } from '@/types/schemas'
import CalendarioMes from './CalendarioMes.vue'
import CalendarioSemana from './CalendarioSemana.vue'
import CalendarioDia from './CalendarioDia.vue'
import CalendarioAgenda from './CalendarioAgenda.vue'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'

const visualizacao = ref<'mes' | 'semana' | 'dia' | 'agenda'>('mes')
const selectedDate = defineModel('selectedDate', {
  default: new Date(),
})
const arenaIdFilter = ref(null)
const arenaLabel = ref()
const statusFilter = ref('null')

provide('visualizacao', visualizacao)
provide('selectedDate', selectedDate)

interface Props {
  eventos: ArenaAgendamentos[]
  title: string
  description?: string
}
const props = defineProps<Props>()

const eventosComputed = computed(() => {
  let result = props.eventos

  if (arenaIdFilter.value) {
    result = result
      .filter((e) => e.Quadra?.id === arenaIdFilter.value)
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
  }

  if (statusFilter.value !== 'null') {
    result = result.filter((e) => e.status === statusFilter.value)
  }

  return result
})

const filterFeedback = provideFilterFeedback({
  filters: () => ({ arenaId: arenaIdFilter.value, status: statusFilter.value }),
  clear: () => {
    arenaIdFilter.value = null
    arenaLabel.value = undefined
    statusFilter.value = 'null'
  },
})
</script>

<template>
  <Card class="shadow-md rounded-lg bg-background">
    <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
      <CardTitle class="flex min-w-0 items-center text-lg font-normal">
        <div class="flex flex-col">
          <div class="flex items-center gap-2">
            <span
              v-show="arenaLabel"
              class="text-xs bg-teal-500 text-white dark:bg-teal-800 border border-teal-700 px-2 py-0.5 rounded-xl"
              >{{ arenaLabel }}</span
            >
            <h1>{{ title }}</h1>
          </div>
          <span v-if="description" class="text-sm text-muted-foreground">{{ description }}</span>
        </div>
      </CardTitle>
      <div class="flex w-full min-w-0 flex-wrap items-center gap-2 xl:w-auto">
        <ActiveFilterStatus :count="filterFeedback.count.value" @clear="filterFeedback.clear" />
        <Select v-model="visualizacao">
          <SelectTrigger class="w-full sm:w-36 sm:shrink-0" aria-label="Visualização do calendário">
            <SelectValue placeholder="Visualização" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mes">Mês</SelectItem>
            <SelectItem value="semana">Semana</SelectItem>
            <SelectItem value="dia">Dia</SelectItem>
            <SelectItem value="agenda">Agenda</SelectItem>
          </SelectContent>
        </Select>
        <Select v-model="statusFilter">
          <SelectTrigger
            class="relative w-full overflow-visible sm:w-40 sm:shrink-0"
            aria-label="Filtrar status do calendário"
          >
            <SelectValue placeholder="Selecione o status" />
            <FilterCount :count="filterFeedback.count.value" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="null"> Todas </SelectItem>
              <SelectItem value="CONFIRMADA"> Confirmadas </SelectItem>
              <SelectItem value="PENDENTE"> Pendentes </SelectItem>
              <SelectItem value="FINALIZADA"> Finalizadas </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
        <div class="w-full min-w-0 sm:w-48 sm:shrink-0">
          <Select2Ajax
            v-model="arenaIdFilter"
            url="/arenas/quadras/select2"
            placeholder="Quadra.."
            v-model:label="arenaLabel"
            :allow-clear="true"
          />
        </div>
      </div>
    </CardHeader>

    <CardContent>
      <CalendarioMes v-if="visualizacao === 'mes'" :eventos="eventosComputed" />
      <CalendarioSemana v-if="visualizacao === 'semana'" :eventos="eventosComputed" />
      <CalendarioDia v-if="visualizacao === 'dia'" :eventos="eventosComputed" />
      <CalendarioAgenda v-if="visualizacao === 'agenda'" :eventos="eventosComputed" />
    </CardContent>
  </Card>
</template>
