<script setup lang="ts">
import type { Component } from 'vue'
import { MoreHorizontal } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { AppTooltip } from '@/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
export type ListingAction = {
  label: string
  icon?: Component
  run: () => unknown
  disabled?: boolean
  destructive?: boolean
}
defineProps<{ label?: string; items: ListingAction[] }>()
</script>
<template>
  <DropdownMenu v-if="items.length">
    <DropdownMenuTrigger as-child>
      <AppTooltip :text="label || 'Ações do registro'"
        ><Button
          type="button"
          variant="ghost"
          size="icon"
          class="size-8"
          :aria-label="label || 'Ações do registro'"
          ><MoreHorizontal class="size-4" aria-hidden="true" /></Button
      ></AppTooltip>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="min-w-44">
      <DropdownMenuItem
        v-for="item in items"
        :key="item.label"
        :disabled="item.disabled"
        :class="
          item.destructive ? 'text-destructive focus:bg-destructive/10 focus:text-destructive' : ''
        "
        @select="item.run()"
        ><component :is="item.icon" v-if="item.icon" class="mr-2 size-4" aria-hidden="true" />{{
          item.label
        }}</DropdownMenuItem
      >
    </DropdownMenuContent>
  </DropdownMenu>
  <span v-else class="text-muted-foreground">—</span>
</template>
