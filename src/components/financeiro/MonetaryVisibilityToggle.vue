<script setup lang="ts">
import { computed } from 'vue'
import { Eye, EyeOff } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { AppTooltip } from '@/components/ui/tooltip'
import { useMonetaryVisibility } from '@/utils/monetaryVisibility'

const { hidden, toggle } = useMonetaryVisibility()
const label = computed(() => `${hidden.value ? 'Mostrar' : 'Ocultar'} valores monetários`)
</script>

<template>
  <AppTooltip :text="label">
    <Button type="button" variant="outline" size="icon" class="h-9 w-9 shrink-0"
      :aria-label="label" :aria-pressed="hidden" @click.stop="toggle">
      <EyeOff v-if="hidden" class="h-4 w-4" aria-hidden="true" />
      <Eye v-else class="h-4 w-4" aria-hidden="true" />
    </Button>
  </AppTooltip>
</template>
