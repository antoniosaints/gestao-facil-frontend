<script setup lang="ts">
import { computed } from 'vue'
import {
  CheckCircle2,
  Clock3,
  ClockAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-vue-next'
import { Badge } from '@/components/ui/badge'
import { activeThemeCustomization } from '@/utils/theme'
import type { ParcelaListing } from './columns'
import type { ModalidadeLancamento } from '../tabela/modalidade'

const props = defineProps<{
  kind: 'tipo' | 'status'
  tipo: ParcelaListing['tipo']
  status: ParcelaListing['status'] | 'PARCIAL' | 'EM_DIA' | 'VENCENDO'
  detail?: string
  modalidade?: ModalidadeLancamento
}>()

const formato = computed(() => {
  if (props.modalidade === 'RECORRENTE')
    return {
      label: 'Recorrente',
      classes: 'text-violet-800 dark:text-violet-300',
    }
  if (props.modalidade === 'PARCELADO')
    return {
      label: 'Parcelado',
      classes: 'text-amber-900 dark:text-amber-300',
    }
  return {
    label: 'À vista',
    classes: 'text-slate-700 dark:text-slate-200',
  }
})

const presentation = computed(() => {
  if (props.kind === 'tipo') {
    return props.tipo === 'RECEITA'
      ? {
          label: 'Receita',
          icon: TrendingUp,
          classes:
            'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300',
        }
      : {
          label: 'Despesa',
          icon: TrendingDown,
          classes:
            'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300',
        }
  }
  if (props.status === 'PAGO')
    return {
      label: props.tipo === 'RECEITA' ? 'Recebido' : 'Pago',
      icon: CheckCircle2,
      classes:
        'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/50 dark:text-blue-300',
    }
  if (props.status === 'EM_DIA' || props.status === 'PARCIAL')
    return {
      label: 'Em dia',
      icon: CheckCircle2,
      classes:
        'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300',
    }
  if (props.status === 'VENCENDO')
    return {
      label: 'Vencendo',
      icon: Clock3,
      classes:
        'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
    }
  if (props.status === 'ATRASADO')
    return {
      label: 'Em atraso',
      icon: ClockAlert,
      classes:
        'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300',
    }
  return {
    label: 'Pendente',
    icon: Clock3,
    classes:
      'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
  }
})
</script>

<template>
  <Badge
    v-if="kind === 'tipo'"
    variant="outline"
    class="flex h-6 w-max shrink-0 items-center gap-1 overflow-hidden rounded-md px-2 py-0 font-semibold leading-none"
    :class="presentation.classes"
    :style="{ borderWidth: activeThemeCustomization.bordaBadgeCell ? '1px' : '0' }"
  >
    <span class="flex items-center gap-1 whitespace-nowrap text-[11px]">
      <component :is="presentation.icon" class="h-3 w-3 shrink-0" aria-hidden="true" />
      {{ presentation.label }}
    </span>
    <span aria-hidden="true" class="text-[11px] font-normal text-muted-foreground">|</span>
    <span class="flex items-center gap-1 whitespace-nowrap text-[11px]" :class="formato.classes">
      {{ formato.label }}
    </span>
  </Badge>
  <Badge
    v-else
    variant="outline"
    class="h-6 w-max shrink-0 gap-1.5 whitespace-nowrap rounded-md px-2 py-0 text-xs font-semibold leading-none"
    :class="presentation.classes"
    :style="{ borderWidth: activeThemeCustomization.bordaBadgeCell ? '1px' : '0' }"
  >
    <component :is="presentation.icon" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    <span
      >{{ presentation.label }} <span v-if="detail" class="font-medium">{{ detail }}</span></span
    >
  </Badge>
</template>
