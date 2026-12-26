<script setup lang="ts">
import { computed } from 'vue'
import {
  CheckCircle2,
  Clock3,
  ClockAlert,
  TrendingDown,
  TrendingUp,
  Ungroup,
} from 'lucide-vue-next'
import { Badge } from '@/components/ui/badge'
import { activeThemeCustomization } from '@/utils/theme'
import type { ParcelaListing } from './columns'

const props = defineProps<{
  kind: 'tipo' | 'status'
  tipo: ParcelaListing['tipo']
  status: ParcelaListing['status'] | 'PARCIAL'
  detail?: string
}>()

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
  if (props.status === 'PARCIAL')
    return {
      label: 'Parcial',
      icon: Ungroup,
      classes:
        'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-800/70 dark:bg-violet-950/50 dark:text-violet-300',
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
      'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300',
  }
})
</script>

<template>
  <Badge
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
