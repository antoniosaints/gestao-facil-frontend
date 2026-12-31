<script setup lang="ts">
import { maskMonetaryText, formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { computed } from 'vue'
import type { ClientesFornecedores } from '@/types/schemas'
import type { ClienteFinanceiro } from '@/types/clienteFinanceiro'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  BadgeCheck,
  CalendarDays,
  ChartNoAxesCombined,
  FileText,
  Mail,
  MapPin,
  MessageCircleMore,
  Pencil,
  ShoppingCart,
  TrendingUp,
  UserRound,
  Wrench,
} from 'lucide-vue-next'

import { formatFinancialDate } from '@/utils/financialDate'

const props = defineProps<{
  cliente?: ClientesFornecedores & { createdAt?: string }
  vendas?: { total?: number; quantidade?: number; lucroEstimado?: number | string }
  compras?: { total?: number; quantidade?: number }
  ordens?: { total?: number; quantidade?: number }
  financeiro?: ClienteFinanceiro
}>()
defineEmits<{ editar: [] }>()
const active = computed(() => props.cliente?.status === 'ATIVO')
const fields = computed(() => [
  { label: 'Documento', value: props.cliente?.documento, icon: FileText },
  { label: 'E-mail', value: props.cliente?.email, icon: Mail },
  {
    label: 'Telefone / WhatsApp',
    value: props.cliente?.whastapp || props.cliente?.telefone,
    icon: MessageCircleMore,
  },
  {
    label: 'Cidade / UF',
    value: [props.cliente?.cidade, props.cliente?.estado].filter(Boolean).join(' / '),
    icon: MapPin,
  },
])
const address = computed(() =>
  [props.cliente?.endereco, props.cliente?.numero, props.cliente?.bairro, props.cliente?.cep]
    .filter(Boolean)
    .join(' · '),
)
const movements = computed(() => [
  {
    label: props.cliente?.tipo === 'FORNECEDOR' ? 'Compras' : 'Vendas',
    value: props.cliente?.tipo === 'FORNECEDOR' ? props.compras?.total : props.vendas?.total,
    description: `${(props.cliente?.tipo === 'FORNECEDOR' ? props.compras?.quantidade : props.vendas?.quantidade) ?? 0} operações`,
    icon: ShoppingCart,
    tone: 'bg-primary/15 text-primary',
  },
  {
    label: 'Ordens de serviço',
    value: props.ordens?.total,
    description: `${props.ordens?.quantidade ?? 0} aprovadas ou faturadas`,
    icon: Wrench,
    tone: 'bg-primary/15 text-primary',
  },
  {
    label: 'Lucro estimado',
    value: Number(props.vendas?.lucroEstimado ?? 0),
    description: 'Baseado no custo de estoque',
    icon: TrendingUp,
    tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
])
</script>

<template>
  <aside
    class="grid min-w-0 content-start gap-4 md:grid-cols-2 2xl:grid-cols-1"
    aria-label="Perfil e movimentações do cliente"
  >
    <Card class="customer-detail-card min-w-0">
      <CardHeader class="flex flex-row items-center justify-between gap-2 space-y-0 p-4 pb-2">
        <CardTitle class="text-base">Dados do cliente</CardTitle>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="h-8 w-8 shrink-0"
          aria-label="Editar dados do cliente"
          @click="$emit('editar')"
          ><Pencil class="h-4 w-4"
        /></Button>
      </CardHeader>
      <CardContent class="space-y-4 p-4 pt-0">
        <dl class="space-y-3.5">
          <div v-for="field in fields" :key="field.label" class="flex items-start gap-3">
            <component
              :is="field.icon"
              class="mt-0.5 h-[1.125rem] w-[1.125rem] shrink-0 text-muted-foreground"
            />
            <div class="min-w-0">
              <dt class="text-xs text-muted-foreground">{{ field.label }}</dt>
              <dd class="mt-0.5 break-words text-sm font-medium [overflow-wrap:anywhere]">
                {{ field.value || 'Não informado' }}
              </dd>
            </div>
          </div>
        </dl>
        <dl class="space-y-3 border-t pt-4 text-xs">
          <div class="flex items-center gap-2">
            <UserRound class="h-4 w-4 shrink-0 text-muted-foreground" />
            <dt class="text-muted-foreground">Tipo de cadastro</dt>
            <dd class="ml-auto font-semibold">{{ cliente?.tipo || 'Não informado' }}</dd>
          </div>
          <div class="flex items-center gap-2">
            <BadgeCheck class="h-4 w-4 shrink-0 text-muted-foreground" />
            <dt class="text-muted-foreground">Situação</dt>
            <dd class="ml-auto">
              <Badge
                variant="outline"
                class="gap-1 text-[11px]"
                :class="
                  active
                    ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400'
                    : 'text-muted-foreground'
                "
                ><span class="h-1 w-1 rounded-full bg-current"></span
                >{{ cliente?.status || 'Não informado' }}</Badge
              >
            </dd>
          </div>
          <div class="flex items-center gap-2">
            <CalendarDays class="h-4 w-4 shrink-0 text-muted-foreground" />
            <dt class="text-muted-foreground">Cliente desde</dt>
            <dd class="ml-auto text-right font-semibold">
              {{ cliente?.createdAt ? formatFinancialDate(cliente.createdAt) : 'Não informado' }}
            </dd>
          </div>
        </dl>
        <details v-if="address || cliente?.observacaos" class="border-t pt-3 text-xs">
          <summary class="cursor-pointer font-medium">Mais informações</summary>
          <p v-if="address" class="mt-3 break-words leading-relaxed">
            <span class="mb-1 block text-muted-foreground">Endereço</span>{{ address }}
          </p>
          <p class="mt-2 whitespace-pre-wrap break-words leading-relaxed text-muted-foreground">
            {{ cliente?.observacaos }}
          </p>
        </details>
      </CardContent>
    </Card>
    <Card class="customer-detail-card min-w-0">
      <CardHeader class="p-4 pb-2"
        ><CardTitle class="flex items-center gap-2 text-sm"
          ><ChartNoAxesCombined class="h-4 w-4 shrink-0" />Resumo de movimentações</CardTitle
        ></CardHeader
      >
      <CardContent class="p-4 pt-0">
        <dl class="divide-y">
          <div v-for="item in movements" :key="item.label" class="flex items-start gap-3 py-4">
            <span class="rounded-lg p-2" :class="item.tone"
              ><component :is="item.icon" class="h-4 w-4"
            /></span>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 text-sm">
                <dt class="font-medium">{{ item.label }}</dt>
                <dd class="font-semibold tabular-nums">{{ privateCurrency(item.value ?? 0) }}</dd>
              </div>
              <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
                {{ maskMonetaryText(item.description) }}
              </p>
            </div>
          </div>
        </dl>
        <div class="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
          <span class="text-muted-foreground">Saldo pendente</span
          ><strong class="tabular-nums">{{
            privateCurrency((financeiro?.pendenteReceber ?? 0) - (financeiro?.pendentePagar ?? 0))
          }}</strong>
        </div>
      </CardContent>
    </Card>
  </aside>
</template>
