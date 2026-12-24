<script setup lang="ts">
import { useMediaQuery } from "@vueuse/core"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet"
import { computed, inject, provide, ref, watch, type CSSProperties } from "vue";
import { X, type LucideIcon } from "lucide-vue-next";
import { allocateModalLayer, modalLayerKey } from "./modal-layer";

// Reativo vindo de fora (pode ter vários na mesma página)
const isOpen = defineModel<boolean>("open", { default: false })

// Propriedades fixas do componente
const { size, themeStyle, desktopVariant, mobileVariant, ignoreToastInteractions } = defineProps<{
    icon?: LucideIcon
    title: string
    description?: string,
    size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl'
    themeStyle?: CSSProperties
    desktopVariant?: 'dialog' | 'sheet'
    /** Keeps slotted form state mounted when crossing the mobile breakpoint. */
    mobileVariant?: 'drawer' | 'dialog'
    /** Toasts live outside the dialog portal and must not dismiss its form. */
    ignoreToastInteractions?: boolean
    contentClass?: string
    headerClass?: string
    bodyClass?: string
    bodyKey?: string | number
}>()

function onInteractOutside(event: { detail: { originalEvent: Event }; preventDefault: () => void }) {
    const target = event.detail.originalEvent.target
    if (ignoreToastInteractions && target instanceof Element && target.closest('.mf-toast')) {
        event.preventDefault()
    }
}

const sizeClasses: Record<string, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
    '7xl': 'max-w-7xl',
}

const sizeModal = computed(() => size ? sizeClasses[size] : 'max-w-4xl')

const isDesktop = useMediaQuery("(min-width: 768px)")
const parentLayer = inject(modalLayerKey, null)
const layer = ref(60)

provide(modalLayerKey, layer)

watch(
    () => isOpen.value,
    (open) => {
        if (open) {
            layer.value = allocateModalLayer(parentLayer?.value)
        }
    },
    { immediate: true }
)

const overlayStyle = computed(() => ({
    zIndex: layer.value,
}))

const contentStyle = computed(() => ({
    ...themeStyle,
    zIndex: layer.value + 1,
}))
</script>

<template>
    <div class="contents">
        <!-- Desktop: painel lateral opcional -->
        <Sheet v-if="isDesktop && desktopVariant === 'sheet'" v-model:open="isOpen">
            <SheetContent :overlay-style="overlayStyle" :content-style="contentStyle"
                :class="[sizeModal, 'modal-form-content min-w-0 p-0', contentClass]">
                <SheetHeader :class="headerClass || 'p-6 pb-0'">
                    <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                            <SheetTitle class="font-normal text-xl -mb-1 flex items-center gap-1 break-words">
                                <component v-if="icon" :is="icon" class="h-5 w-5 shrink-0 inline-flex" />
                                <slot name="title">{{ title }}</slot>
                            </SheetTitle>
                            <SheetDescription v-if="description || $slots.description">
                                <slot name="description">{{ description }}</slot>
                            </SheetDescription>
                        </div>
                        <slot name="header-actions" />
                    </div>
                </SheetHeader>
                <div :key="bodyKey" class="modal-form-body min-w-0 min-h-0" :class="bodyClass || 'grid content-start min-h-0 flex-1 gap-4 overflow-y-auto px-2 py-4'">
                    <slot />
                </div>
                <div v-if="$slots.footer" class="modal-form-footer min-w-0 shrink-0 border-t bg-background px-4 sm:px-6 py-4"><slot name="footer" /></div>
            </SheetContent>
        </Sheet>

        <!-- Desktop: modal central -->
        <Dialog v-else-if="isDesktop || mobileVariant === 'dialog'" v-model:open="isOpen">
            <DialogContent class="p-0 max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto]"
                @interact-outside="onInteractOutside"
                :overlay-style="overlayStyle" :content-style="contentStyle"
                :class="[sizeModal, 'modal-form-content min-w-0 mx-auto overflow-hidden', contentClass]">
                <DialogHeader :class="headerClass || 'p-6 pb-0'">
                    <div class="flex items-start justify-between gap-3 pr-8">
                        <div class="min-w-0">
                            <DialogTitle class="font-normal text-xl -mb-1 flex items-center gap-1 break-words">
                                <component v-if="icon" :is="icon" class="h-5 w-5 shrink-0 inline-flex" />
                                <slot name="title">{{ title }}</slot>
                            </DialogTitle>
                            <DialogDescription v-if="description || $slots.description">
                                <slot name="description">{{ description }}</slot>
                            </DialogDescription>
                        </div>
                        <slot name="header-actions" />
                    </div>
                </DialogHeader>
                <div :key="bodyKey" class="modal-form-body min-w-0 min-h-0" :class="bodyClass || 'grid content-start gap-4 py-4 overflow-y-auto px-2'">
                    <slot />
                </div>
                <div v-if="$slots.footer" class="modal-form-footer min-w-0 shrink-0 border-t bg-background px-4 sm:px-6 py-4"><slot name="footer" /></div>
            </DialogContent>
        </Dialog>

        <!-- Mobile: Drawer -->
        <Drawer v-else v-model:open="isOpen">
            <DrawerContent :overlay-style="overlayStyle" :content-style="contentStyle" :class="['modal-form-content min-w-0 max-h-[calc(100dvh-1rem)] overflow-hidden', contentClass]">
                <DrawerHeader :class="headerClass || 'shrink-0 text-left'">
                    <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2">
                        <div class="min-w-0">
                            <DrawerTitle class="break-words"><slot name="title">{{ title }}</slot></DrawerTitle>
                            <DrawerDescription v-if="description || $slots.description">
                                <slot name="description">{{ description }}</slot>
                            </DrawerDescription>
                        </div>
                        <button type="button" class="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Fechar" @click="isOpen = false"><X class="h-4 w-4" aria-hidden="true" /></button>
                        <div v-if="$slots['header-actions']" class="col-span-2 flex min-w-0 flex-wrap items-center gap-2">
                            <slot name="header-actions" />
                        </div>
                    </div>
                </DrawerHeader>
                <div :key="bodyKey" class="modal-form-body min-w-0 min-h-0" :class="bodyClass || 'min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(1.5rem,env(safe-area-inset-bottom))]'">
                    <slot />
                </div>
                <div v-if="$slots.footer" class="modal-form-footer min-w-0 shrink-0 border-t bg-background px-4 sm:px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"><slot name="footer" /></div>
            </DrawerContent>
        </Drawer>
    </div>
</template>

<style>
/* Apenas limites de largura; a disposição de cada formulário continua local. */
.modal-form-content { overflow: clip; }
/* O contêiner recebe foco ao abrir; os controles mantêm seus indicadores próprios. */
.modal-form-content:focus { outline: none; }
.modal-form-body :where(form, fieldset, .grid > *, .flex > *) { min-width: 0; }
.modal-form-content :where(h2, p) { overflow-wrap: break-word; }
.modal-form-body { scroll-padding-block: 1rem; }
@media (max-width: 767px) {
  .modal-form-footer > .flex { flex-wrap: wrap; gap: .5rem; }
  .modal-form-footer :where(button, a) { max-width: 100%; white-space: normal; height: auto; min-height: 2.25rem; }
}
</style>
