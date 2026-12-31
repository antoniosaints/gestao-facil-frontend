<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { computed, ref } from 'vue'
import type { ClienteScore } from '@/types/clienteFinanceiro'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'


const props = defineProps<{ score?: ClienteScore; wide?: boolean; compact?: boolean }>()
const open = ref(false)
const value = computed(() => Math.max(0, Math.min(100, props.score?.valor ?? 50)))
const labels = {
  SEM_HISTORICO: 'Sem histórico',
  EXCELENTE: 'Excelente',
  BOM: 'Bom',
  ATENCAO: 'Atenção',
  CRITICO: 'Crítico',
}
const label = computed(() => (props.score ? labels[props.score.faixa] : 'Indisponível'))
const tone = computed(() =>
  !props.score || props.score.faixa === 'SEM_HISTORICO'
    ? 'bg-muted-foreground'
    : value.value >= 70
      ? 'bg-emerald-500'
      : value.value >= 40
        ? 'bg-amber-500'
        : 'bg-red-500',
)
</script>

<template>
  <TooltipProvider :delay-duration="150">
    <Tooltip v-model:open="open" disable-closing-trigger>
      <TooltipTrigger as-child>
        <button
          type="button"
          class="rounded-md px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
          :class="[wide ? 'w-full' : 'w-36', compact ? 'py-0.5' : 'py-2']"
          :aria-label="`Score do cliente: ${score ? `${value} de 100, ${label}` : label}. Ver valores a receber`"
          @click="open = true"
        >
          <span
            class="flex items-center justify-between gap-2 text-xs"
            :class="compact ? 'mb-0.5 leading-4' : 'mb-2'"
            ><span class="text-muted-foreground">{{ label }}</span
            ><span class="font-semibold tabular-nums"
              >{{ score ? value : '—'
              }}<span class="font-normal text-muted-foreground"> / 100</span></span
            ></span
          >
          <span
            class="relative block rounded-full bg-muted"
            :class="compact ? 'h-1' : 'h-1.5'"
            :role="score ? 'meter' : undefined"
            :aria-hidden="!score || undefined"
            aria-label="Score financeiro do cliente"
            :aria-valuenow="score ? value : undefined"
            :aria-valuetext="label"
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span
              class="absolute inset-y-0 left-0 rounded-full"
              :class="tone"
              :style="{ width: `${score ? value : 0}%` }"
            ></span>
            <span
              v-if="score"
              class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background shadow-sm"
              :class="[tone, compact ? 'h-2 w-2' : 'h-3 w-3']"
              :style="{ left: `${Math.max(4, Math.min(96, value))}%` }"
            ></span>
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
          <p class="text-xs">
            {{
              score.faixa === 'SEM_HISTORICO'
                ? 'Sem pagamentos ou atrasos avaliáveis. Pontuação inicial neutra.'
                : `${score.pagamentosAvaliados} pagamentos avaliados; ${score.pagamentosEmAtraso} pagos em atraso.`
            }}
          </p>
        </template>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
