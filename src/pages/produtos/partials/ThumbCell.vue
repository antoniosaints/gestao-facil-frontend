<script setup lang="ts">
import { ref, watch } from 'vue'
import { resolveFileUrl } from '@/utils/fileUrl'
import { ImageOff } from 'lucide-vue-next'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

const props = defineProps<{
  image?: string | null
  alt?: string
}>()

// Lightbox local ao clicar na miniatura (teleportado para o body, igual aos detalhes do produto).
const preview = ref('')
const failed = ref(false)
watch(() => props.image, () => { failed.value = false; preview.value = '' })
function abrir() {
  if (props.image) preview.value = resolveFileUrl(props.image)
}
</script>

<template>
  <div>
    <button v-if="image && !failed" type="button" class="block rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" :aria-label="`Ampliar ${alt || 'imagem do produto'}`" @click.stop="abrir">
    <img
      :src="resolveFileUrl(image)"
      :alt="alt || 'Imagem do produto'"
      class="h-9 w-9 shrink-0 cursor-zoom-in rounded-md border border-border object-cover"
      width="36" height="36" loading="lazy" decoding="async" @error="failed = true"
    />
    </button>
    <div v-else class="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-dashed border-border text-muted-foreground/60">
      <ImageOff class="h-4 w-4" aria-hidden="true" /><span class="sr-only">Imagem indisponível</span>
    </div>

    <Dialog :open="!!preview" @update:open="value => { if (!value) preview = '' }">
      <DialogContent class="products-dialog max-w-3xl p-6">
        <DialogTitle class="sr-only">{{ alt || 'Imagem do produto' }}</DialogTitle>
        <DialogDescription class="sr-only">Prévia ampliada. Pressione Escape para fechar.</DialogDescription>
        <img :src="preview" :alt="alt || 'Imagem do produto'" class="mx-auto max-h-[80dvh] max-w-full rounded-md object-contain" decoding="async" />
      </DialogContent>
    </Dialog>
  </div>
</template>
