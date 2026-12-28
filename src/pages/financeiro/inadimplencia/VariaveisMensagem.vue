<script setup lang="ts">
import { AppTooltip } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { variaveisInadimplencia } from '@/utils/inadimplenciaMensagem'
defineEmits<{ insert: [token: string] }>()
</script>

<template>
  <div class="mt-2 flex flex-wrap gap-1.5">
    <AppTooltip v-for="variable in variaveisInadimplencia" :key="variable.token" :text="variable.description">
      <Button   type="button"
        size="sm" variant="outline" class="h-7 px-2 text-[11px]"
        @mousedown.prevent @click="$emit('insert', variable.token)">{{ variable.label }}</Button>
    </AppTooltip>
  </div>
  <details class="mt-2 text-xs text-muted-foreground">
    <summary class="cursor-pointer py-1">O que cada variável mostra</summary>
    <dl class="mt-2 grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
      <div v-for="variable in variaveisInadimplencia" :key="variable.token">
        <dt class="font-medium text-foreground">{{ variable.token }}</dt>
        <dd class="mt-0.5">{{ variable.description }}</dd>
      </div>
    </dl>
  </details>
</template>
