<script setup lang="ts">
import { computed } from 'vue'
import { Eye, EyeOff } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { AppTooltip } from '@/components/ui/tooltip'
import { useMetaValueVisibility } from '@/composables/useMetaValueVisibility'

const props = defineProps<{ metaId?: number; metaName?: string; metaIds?: number[] }>()
const { areValuesHidden, toggleValues, setValuesHidden } = useMetaValueVisibility()
const hidden = computed(() => props.metaIds
  ? props.metaIds.length > 0 && props.metaIds.every(areValuesHidden)
  : props.metaId != null && areValuesHidden(props.metaId))
const label = computed(() => `${hidden.value ? 'Mostrar' : 'Ocultar'} valores monetários de ${props.metaIds ? 'todas as metas' : props.metaName}`)
function toggle() {
  if (props.metaIds) setValuesHidden(props.metaIds, !hidden.value)
  else if (props.metaId != null) toggleValues(props.metaId)
}
</script>

<template>
  <AppTooltip :text="label">
    <Button
      type="button"
      variant="ghost"
      size="icon"
      class="relative z-10 h-8 w-8 shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground"
      :aria-label="label"
      :aria-pressed="hidden"
      :disabled="metaIds != null && !metaIds.length"
      @click.stop.prevent="toggle"
    >
      <EyeOff v-if="hidden" class="h-4 w-4" aria-hidden="true" />
      <Eye v-else class="h-4 w-4" aria-hidden="true" />
    </Button>
  </AppTooltip>
</template>
