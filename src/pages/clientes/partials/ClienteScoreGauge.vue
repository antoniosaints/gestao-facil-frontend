<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { computed, ref } from 'vue'
import type { ClienteScore } from '@/types/clienteFinanceiro'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'


const props = defineProps<{ score?: ClienteScore }>()
const open = ref(false)
const value = computed(() => Math.max(0, Math.min(100, props.score?.valor ?? 0)))
const label = computed(() =>
  props.score
    ? {
        SEM_HISTORICO: 'Sem histórico',
        EXCELENTE: 'Excelente',
        BOM: 'Bom',
        ATENCAO: 'Atenção',
        CRITICO: 'Crítico',
      }[props.score.faixa]
    : 'Indisponível',
)
const tone = computed(() =>
  !props.score || props.score.faixa === 'SEM_HISTORICO'
    ? 'text-muted-foreground'
    : value.value >= 70
      ? 'text-emerald-600 dark:text-emerald-400'
      : value.value >= 40
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400',
)
</script>

<template>
  <TooltipProvider :delay-duration="150">
    <Tooltip v-model:open="open" disable-closing-trigger>
      <TooltipTrigger as-child>
        <button
          type="button"
          class="relative mx-auto block h-36 w-44 max-w-full rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          :aria-label="`Score do cliente: ${score ? `${value} de 100, ${label}` : label}. Ver valores a receber`"
          @click="open = true"
        >
          <span
            class="block h-full w-full"
            :role="score ? 'meter' : undefined"
            :aria-hidden="!score || undefined"
            aria-label="Score financeiro do cliente"
            :aria-valuenow="score ? value : undefined"
            :aria-valuetext="label"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <svg viewBox="0 0 200 160" class="h-full w-full" fill="none" aria-hidden="true">
              <path
                d="M 34.18 138 A 76 76 0 1 1 165.82 138"
                pathLength="100"
                class="stroke-muted-foreground/30"
                stroke-width="11"
                stroke-linecap="round"
              />
              <path
                v-if="score && value > 0"
                d="M 34.18 138 A 76 76 0 1 1 165.82 138"
                pathLength="100"
                :class="tone"
                stroke="currentColor"
                stroke-width="11"
                stroke-linecap="round"
                :stroke-dasharray="`${value} 100`"
              />
            </svg>
            <span class="absolute inset-x-0 top-[4.25rem] flex flex-col items-center gap-2">
              <span class="flex items-baseline gap-1 font-bold tabular-nums"
                ><span class="text-2xl text-foreground">{{ score ? value : '—' }}</span
                ><span class="text-sm font-medium text-muted-foreground">/ 100</span></span
              >
              <span
                class="rounded-full border border-current px-2.5 py-0.5 text-xs font-medium"
                :class="tone"
                >{{ label }}</span
              >
            </span>
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent class="max-w-72 space-y-1 p-3">
        <p class="font-semibold">Score {{ score ? `${value}/100 · ${label}` : 'indisponível' }}</p>
        <template v-if="score">
          <p>
            Total a receber: <strong>{{ privateCurrency(score.totalReceber) }}</strong>
          </p>
          <p>
            Em atraso: {{ privateCurrency(score.totalVencido) }} · {{ score.maiorAtrasoDias }} dias
          </p>
          <p v-if="score.faixa === 'SEM_HISTORICO'" class="text-xs">
            Pontuação inicial neutra: sem pagamentos ou atrasos avaliáveis.
          </p>
        </template>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
