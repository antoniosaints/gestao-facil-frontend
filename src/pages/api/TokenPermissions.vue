<script setup lang="ts">
import { computed } from 'vue'
import { ShieldCheck } from 'lucide-vue-next'
import type { ApiScope } from '@/repositories/api-repository'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

const props = defineProps<{
  permissions: ApiScope[]
  labels: { codigo: ApiScope; nome: string }[]
  tokenName: string
}>()
const label = (scope: ApiScope) => props.labels.find(item => item.codigo === scope)?.nome || scope
const groups = computed(() => [
  { name: 'Produtos e estoque', prefix: 'produtos:' },
  { name: 'Vendas', prefix: 'vendas:' },
  { name: 'Financeiro', prefix: 'financeiro:' },
  { name: 'Serviços', prefix: 'servicos:' },
  { name: 'Ordens de serviço', prefix: 'ordens-servico:' },
].map(group => ({ ...group, scopes: props.permissions.filter(scope => scope.startsWith(group.prefix)) }))
  .filter(group => group.scopes.length))
</script>

<template>
  <span v-if="!permissions.length" class="text-sm text-muted-foreground">Sem permissões</span>
  <Popover v-else>
    <PopoverTrigger as-child>
      <Button variant="ghost" size="sm" class="h-9 max-w-full justify-start gap-2 px-2 font-normal" :aria-label="`Ver ${permissions.length} ${permissions.length === 1 ? 'permissão' : 'permissões'} de ${tokenName}`">
        <ShieldCheck class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span class="max-w-40 truncate text-left">{{ label(permissions[0]!) }}</span>
        <span v-if="permissions.length > 1" class="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums">+{{ permissions.length - 1 }}</span>
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" class="w-80 p-0" :aria-label="`Permissões de ${tokenName}`">
      <div class="space-y-1 border-b px-4 py-3">
        <p class="break-words text-sm font-semibold">{{ tokenName }}</p>
        <p class="text-xs text-muted-foreground">{{ permissions.length }} {{ permissions.length === 1 ? 'permissão concedida' : 'permissões concedidas' }}</p>
      </div>
      <div class="max-h-72 space-y-4 overflow-y-auto p-4">
        <div v-for="group in groups" :key="group.prefix" class="space-y-2">
          <h3 class="text-xs font-semibold text-muted-foreground">{{ group.name }}</h3>
          <ul class="space-y-2">
            <li v-for="scope in group.scopes" :key="scope" class="flex items-start gap-2 text-sm">
              <ShieldCheck class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{{ label(scope) }}</span>
            </li>
          </ul>
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>
