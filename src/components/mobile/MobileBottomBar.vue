<template>
  <div
    v-if="filterFeedback && filterFeedback.count.value > 0"
    aria-hidden="true"
    class="shrink-0 md:hidden"
    :style="{ height: `${filterStripHeight}px` }"
  />
  <nav
    ref="navigation"
    aria-label="Ações desta página"
    class="operation-mobile fixed bottom-0 left-0 z-20 flex w-full justify-around gap-1 border-t border-border bg-card px-2 pt-4 shadow-lg dark:border-border-dark dark:bg-card-dark md:hidden"
  >
    <div
      v-if="filterFeedback && filterFeedback.count.value > 0"
      ref="filterStrip"
      class="absolute inset-x-0 bottom-full flex justify-center border-t bg-card px-2 py-2 shadow-sm"
    >
      <ActiveFilterStatus
        inline
        :count="filterFeedback.count.value"
        :show-open="Boolean(filterFeedback.open)"
        @open="filterFeedback.open?.()"
        @clear="filterFeedback.clear"
      />
    </div>
    <slot />
  </nav>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useElementSize } from '@vueuse/core'
import ActiveFilterStatus from '@/components/formulario/ActiveFilterStatus.vue'
import { useFilterFeedback } from '@/composables/useFilterFeedback'
const filterFeedback = useFilterFeedback()
const filterStrip = ref<HTMLElement | null>(null)
const navigation = ref<HTMLElement | null>(null)
// A raiz é um fragmento. Expõe o limite real da barra, incluindo a faixa de filtros.
defineExpose({ boundaryElement: computed(() => filterStrip.value ?? navigation.value) })
const { height: filterStripHeight } = useElementSize(filterStrip, undefined, { box: 'border-box' })
</script>

<style>
:root {
  --mobile-nav-height: calc(5rem + env(safe-area-inset-bottom, 0px));
}
nav.operation-mobile {
  height: var(--mobile-nav-height);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
nav.operation-mobile > :is(button, a) {
  min-width: 44px;
  min-height: 44px;
  flex: 1 1 0%;
  font-size: 0.75rem;
}
nav.operation-mobile > :is(button, a) > .text-xs {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
