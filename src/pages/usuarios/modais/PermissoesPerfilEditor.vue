<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Blocks, Boxes, BrainCircuit, CalendarDays, ChartNoAxesCombined, ChartPie, Check,
  CircleDollarSign, CreditCard, FileCheck2, FolderOpen, Gem, Globe2, HandCoins,
  Headset, Info, ListFilter, LockKeyhole, MessageCircle, PackagePlus, PiggyBank,
  Plug, Repeat2, Search, Settings, ShieldCheck, ShoppingCart, Store, Target,
  Ticket, UserRoundCog, Users, UtensilsCrossed, Wrench, X, type LucideIcon,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { AppTooltip } from '@/components/ui/tooltip'
import type { ModuloPermissoes } from '@/repositories/perfis-repository'

const moduleIcons: Record<string, LucideIcon> = {
  dashboard: ChartPie,
  vendas: ShoppingCart,
  caixas: Store,
  produtos: Boxes,
  clientes: Users,
  servicos: Wrench,
  financeiro: CircleDollarSign,
  caixinhas: PiggyBank,
  cartoes: CreditCard,
  emprestimos: HandCoins,
  relatorios: ChartNoAxesCombined,
  metas: Target,
  usuarios: UserRoundCog,
  perfis: ShieldCheck,
  configuracoes: Settings,
  assinaturas: Repeat2,
  atendimento: Headset,
  loja_virtual: Globe2,
  combos: PackagePlus,
  reservas: CalendarDays,
  arena: Ticket,
  restaurante: UtensilsCrossed,
  ourive: Gem,
  notas_fiscais: FileCheck2,
  core_ia: BrainCircuit,
  whatsapp: MessageCircle,
  integracoes: Plug,
  arquivos: FolderOpen,
}

const props = defineProps<{
  modules: ModuloPermissoes[]
  checked: string[]
  readOnly: boolean
  disabled: boolean
}>()
const emit = defineEmits<{
  togglePermission: [key: string, enabled: boolean]
  toggleModule: [module: ModuloPermissoes]
}>()
const search = ref('')
const onlySelected = ref(false)
const activeCode = ref('')
const selected = computed(() => new Set(props.checked))
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
const query = computed(() => normalize(search.value.trim()))
const visibleModules = computed(() => props.modules.map(module => ({
  ...module,
  permissoes: module.permissoes.filter(permission =>
    (!onlySelected.value || selected.value.has(permission.chave)) &&
    (!query.value || normalize(`${module.nome} ${permission.nome} ${permission.chave}`).includes(query.value)),
  ),
})).filter(module => module.permissoes.length))
const activeModule = computed(() => visibleModules.value.find(module => module.codigo === activeCode.value))
const moduleTotals = computed(() => new Map(props.modules.map(module => [module.codigo, {
  total: module.permissoes.length,
  selected: module.permissoes.filter(permission => selected.value.has(permission.chave)).length,
}])))
const selectedCount = computed(() => props.modules.reduce((total, module) => total + (moduleTotals.value.get(module.codigo)?.selected || 0), 0))
const totalCount = computed(() => props.modules.reduce((total, module) => total + module.permissoes.length, 0))
const editablePermissions = computed(() => activeModule.value?.permissoes.filter(permission => !permission.somenteRoot) || [])
const allSelected = computed(() => editablePermissions.value.length > 0 && editablePermissions.value.every(permission => selected.value.has(permission.chave)))
const filtered = computed(() => Boolean(query.value || onlySelected.value))
const groupAction = computed(() => allSelected.value
  ? filtered.value ? 'Desmarcar exibidas' : 'Desmarcar módulo'
  : filtered.value ? 'Selecionar exibidas' : 'Selecionar módulo')
watch(visibleModules, modules => {
  if (!modules.some(module => module.codigo === activeCode.value)) activeCode.value = modules[0]?.codigo || ''
}, { immediate: true })
function clearFilters() { search.value = ''; onlySelected.value = false }
</script>

<template>
  <section class="min-w-0 space-y-3" aria-labelledby="profile-permissions-heading">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <h3 id="profile-permissions-heading" class="text-base font-semibold">Permissões de acesso</h3>
        <AppTooltip text="São exibidos os módulos disponíveis na sua conta. Ao marcar uma ação, os acessos necessários para realizá-la também são selecionados.">
          <button type="button" aria-label="Como funcionam as permissões" class="rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Info class="size-4" aria-hidden="true" /></button>
        </AppTooltip>
      </div>
      <p class="text-xs text-muted-foreground" role="status" aria-live="polite">{{ selectedCount }} de {{ totalCount }} selecionadas</p>
    </div>

    <div class="flex flex-col gap-2 sm:flex-row">
      <div class="relative min-w-0 flex-1">
        <Search class="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" aria-hidden="true" />
        <Input id="access-permission-search" v-model="search" aria-label="Buscar módulo ou permissão" class="pl-9 pr-9" placeholder="Buscar módulo ou permissão…" />
        <button v-if="search" type="button" aria-label="Limpar busca de permissões" class="absolute right-2 top-2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" @click="search = ''"><X class="size-4" aria-hidden="true" /></button>
      </div>
      <Button type="button" :variant="onlySelected ? 'secondary' : 'outline'" :aria-pressed="onlySelected" class="shrink-0" @click="onlySelected = !onlySelected">
        <ListFilter class="size-4" aria-hidden="true" />Só selecionadas
      </Button>
    </div>

    <div v-if="visibleModules.length" class="flex min-w-0 flex-col overflow-hidden rounded-lg border md:flex-row">
      <nav class="border-b bg-muted/30 p-2 md:w-80 md:shrink-0 md:border-b-0 md:border-r" aria-label="Módulos de permissões">
        <div class="flex gap-1 overflow-x-auto md:max-h-[23rem] md:flex-col md:overflow-y-auto">
          <button
            v-for="module in visibleModules" :key="module.codigo" type="button"
            :aria-pressed="activeCode === module.codigo" aria-controls="access-module-permissions"
            class="flex min-w-36 shrink-0 items-center justify-between gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:min-w-0"
            :class="activeCode === module.codigo ? 'bg-primary/10 font-semibold text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'"
            @click="activeCode = module.codigo"
          >
            <span class="flex min-w-0 flex-1 items-center gap-2.5">
              <component :is="moduleIcons[module.codigo] || Blocks" class="size-4 shrink-0" aria-hidden="true" />
              <span class="min-w-0 break-words">{{ module.nome }}</span>
            </span>
            <span class="shrink-0 text-xs tabular-nums" :aria-label="`${moduleTotals.get(module.codigo)?.selected} de ${moduleTotals.get(module.codigo)?.total} selecionadas`">{{ moduleTotals.get(module.codigo)?.selected }}/{{ moduleTotals.get(module.codigo)?.total }}</span>
          </button>
        </div>
      </nav>
      <div v-if="activeModule" id="access-module-permissions" class="min-w-0 flex-1" role="region" aria-labelledby="access-module-title">
        <div class="flex min-h-16 flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
          <div>
            <h4 id="access-module-title" class="text-sm font-semibold">{{ activeModule.nome }}</h4>
            <p class="mt-0.5 text-xs text-muted-foreground">{{ activeModule.permissoes.length }} {{ filtered ? 'permissões nesta busca' : 'permissões disponíveis' }}</p>
          </div>
          <Button v-if="!readOnly && editablePermissions.length" type="button" variant="outline" size="sm" :disabled="disabled" @click="emit('toggleModule', activeModule)">
            <Check v-if="allSelected" class="size-3.5" aria-hidden="true" />{{ groupAction }}
          </Button>
        </div>
        <fieldset class="min-w-0 p-2 md:max-h-80 md:overflow-y-auto" :disabled="disabled">
          <legend class="sr-only">Permissões de {{ activeModule.nome }}</legend>
          <label
            v-for="permission in activeModule.permissoes" :key="permission.chave"
            class="flex min-h-10 items-start gap-3 rounded-md px-3 py-2.5 text-sm"
            :class="readOnly || disabled || permission.somenteRoot ? 'cursor-default' : 'cursor-pointer hover:bg-muted/60'"
          >
            <Checkbox class="mt-0.5" :model-value="selected.has(permission.chave)" :disabled="readOnly || disabled || permission.somenteRoot" :aria-label="permission.nome" @update:model-value="emit('togglePermission', permission.chave, $event === true)" />
            <span class="min-w-0 flex-1 break-words leading-5">{{ permission.nome }}</span>
            <span v-if="permission.somenteRoot" class="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground"><LockKeyhole class="size-3" aria-hidden="true" />Exclusivo do root</span>
          </label>
        </fieldset>
      </div>
    </div>
    <div v-else class="rounded-lg border border-dashed px-6 py-10 text-center">
      <ShieldCheck class="mx-auto mb-2 size-6 text-muted-foreground" aria-hidden="true" />
      <p class="text-sm font-medium">{{ onlySelected && !search.trim() ? 'Nenhuma permissão selecionada' : 'Nenhuma permissão encontrada' }}</p>
      <p class="mt-1 text-xs text-muted-foreground">{{ filtered ? 'Ajuste a busca ou limpe os filtros para ver as permissões disponíveis.' : 'Não há módulos com permissões disponíveis nesta conta.' }}</p>
      <Button v-if="filtered" type="button" variant="link" size="sm" class="mt-2" @click="clearFilters">Limpar filtros</Button>
    </div>
  </section>
</template>
