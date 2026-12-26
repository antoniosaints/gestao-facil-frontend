<script setup lang="ts">
import EntityLink from '@/components/navigation/EntityLink.vue'

defineProps<{ cliente?: { id?: number; nome: string } | null }>()
</script>

<template>
  <span class="block max-w-[420px] text-[11px] font-normal leading-3 text-muted-foreground">
    <EntityLink
      v-if="cliente?.nome?.trim()"
      kind="cliente"
      client-tab="lancamentos"
      :record-id="cliente.id"
      :label="cliente.nome"
    />
    <span v-else>(sem cliente)</span>
  </span>
</template>
