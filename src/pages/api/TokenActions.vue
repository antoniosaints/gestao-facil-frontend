<script setup lang="ts">
import { LoaderCircle, MoreHorizontal, Trash2, Unplug } from 'lucide-vue-next'
import type { ApiToken } from '@/repositories/api-repository'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

defineProps<{ token: ApiToken; disabled?: boolean; busy?: boolean }>()
defineEmits<{ revoke: []; remove: [] }>()
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button variant="outline" size="sm" class="h-9 w-9 p-0" :disabled="disabled || busy" :aria-label="`Ações do token ${token.nome}`">
        <LoaderCircle v-if="busy" class="size-4 animate-spin" aria-hidden="true" />
        <MoreHorizontal v-else class="size-4" aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="w-44">
      <DropdownMenuItem :disabled="!!token.revogadoEm" @select="$emit('revoke')"><Unplug aria-hidden="true" />Revogar acesso</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem class="text-destructive focus:text-destructive" @select="$emit('remove')"><Trash2 aria-hidden="true" />Excluir token</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
