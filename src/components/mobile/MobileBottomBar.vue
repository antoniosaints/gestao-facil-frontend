<template>
  <nav
    aria-label="Ações desta página"
    class="operation-mobile fixed bottom-0 left-0 z-20 flex w-full justify-around gap-1 border-t border-border bg-card px-2 pt-4 shadow-lg dark:border-border-dark dark:bg-card-dark md:hidden"
  >
    <slot />
  </nav>
</template>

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
