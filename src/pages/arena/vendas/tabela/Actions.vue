<script setup lang="ts">
import { computed } from 'vue'
import { Eye, PackagePlus, Pencil, Trash2 } from 'lucide-vue-next'
import ListingRowActions, { type ListingAction } from '@/components/tabela/ListingRowActions.vue'
import { useComandaStore } from '@/stores/arena/comandaStore'
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
import { Button } from '@/components/ui/button'
import { AppTooltip } from '@/components/ui/tooltip'
import type { ComandaVenda } from '@/types/schemas'
import { deletarComanda } from '../ActionsComandas'
const props = defineProps<{ data: ComandaVenda; presentation?: 'menu' | 'card' }>()
const store = useComandaStore(),
  ui = useUiStore()
const items = computed(() => {
  const id = props.data.id as number
  const actions: ListingAction[] = [
    { label: 'Detalhes da comanda', icon: Eye, run: () => store.openDetalhes(id) },
  ]
  if (props.data.status === 'ABERTA') {
    if (canPerform(ui.usuarioLogged, 'vendas:editar'))
      actions.push(
        { label: 'Editar comanda', icon: Pencil, run: () => store.openUpdate(id) },
        { label: 'Adicionar item', icon: PackagePlus, run: () => store.openAddItem(id) },
      )
    if (canPerform(ui.usuarioLogged, 'vendas:excluir'))
      actions.push({
        label: 'Excluir comanda',
        icon: Trash2,
        destructive: true,
        run: () => deletarComanda(id),
      })
  }
  return actions
})
</script>
<template>
  <div v-if="presentation === 'card'" class="flex flex-wrap items-center justify-between gap-2">
    <Button
      variant="outline"
      size="sm"
      :aria-label="`Detalhes da comanda ${data.id}`"
      @click="store.openDetalhes(data.id as number)"
      ><Eye class="size-4" aria-hidden="true" />Detalhes</Button
    >
    <div v-if="items.length > 1" class="ml-auto flex flex-wrap gap-1">
      <AppTooltip v-for="item in items.slice(1)" :key="item.label" :text="item.label"
        ><Button
          type="button"
          variant="outline"
          size="icon"
          class="size-8"
          :class="
            item.destructive
              ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
              : ''
          "
          :aria-label="`${item.label} #${data.id}`"
          :disabled="item.disabled"
          @click="item.run()"
          ><component :is="item.icon" class="size-4" aria-hidden="true" /></Button
      ></AppTooltip>
    </div>
  </div>
  <ListingRowActions v-else :label="`Ações da comanda ${data.id}`" :items="items" />
</template>
