<script setup lang="ts">
import { computed } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { ConfigProvider } from 'reka-ui'

const desktop = useMediaQuery('(min-width: 768px)')
const scrollBody = computed(() => {
  // assets/main.css mantém o gutter no desktop, inclusive com overflow hidden.
  // O Reka continua bloqueando o fundo, mas não deve compensar esse espaço de novo.
  const stableGutter =
    desktop.value &&
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('scrollbar-gutter', 'stable')
  return stableGutter ? { padding: 0, margin: 0 } : true
})
</script>

<template>
  <ConfigProvider :scroll-body="scrollBody">
    <slot />
  </ConfigProvider>
</template>
