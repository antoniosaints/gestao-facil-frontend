<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { FileText, Download } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import type { CoreIaReportFile } from '@/repositories/gemini-repository'
const props = defineProps<{ file: CoreIaReportFile }>()
const error = ref('')
const urls = new Set<string>()
const timers = new Set<ReturnType<typeof setTimeout>>()
function download() {
  if (!props.file.data) return
  error.value = ''
  try {
    const decoded = atob(props.file.data)
    if (!decoded.startsWith('%PDF-') || decoded.length !== props.file.size)
      throw new Error('PDF inválido')
    const bytes = Uint8Array.from(decoded, (c) => c.charCodeAt(0))
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
    urls.add(url)
    const a = document.createElement('a')
    a.href = url
    a.download = props.file.name
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
    const timer = setTimeout(() => {
      URL.revokeObjectURL(url)
      urls.delete(url)
      timers.delete(timer)
    }, 10000)
    timers.add(timer)
  } catch {
    error.value = 'Não foi possível baixar este PDF. Peça para gerar o relatório novamente.'
  }
}
onBeforeUnmount(() => {
  timers.forEach(clearTimeout)
  urls.forEach((url) => URL.revokeObjectURL(url))
})
</script>
<template>
  <div
    class="min-w-0 rounded-xl border border-primary/20 bg-primary/5 p-3"
    :data-report-file="file.id"
  >
    <div class="flex min-w-0 flex-wrap items-center gap-3">
      <span class="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"
        ><FileText class="size-5" aria-hidden="true"
      /></span>
      <div class="min-w-0 flex-[1_1_8rem]">
        <p class="break-words text-sm font-semibold">{{ file.title }}</p>
        <p class="mt-0.5 break-all text-xs text-muted-foreground">{{ file.name }}</p>
        <p class="mt-1 text-xs text-muted-foreground">
          PDF · {{ Math.max(1, Math.round(file.size / 1024)) }} KB
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        class="min-h-11 shrink-0 gap-2 bg-card"
        :disabled="!file.data"
        :aria-label="`Baixar ${file.title}`"
        @click="download"
        ><Download class="size-4" aria-hidden="true" />Baixar PDF</Button
      >
    </div>
    <p v-if="!file.data" class="mt-2 text-xs text-muted-foreground">
      Arquivo indisponível. Peça para gerar o relatório novamente.
    </p>
    <p v-if="error" role="alert" class="mt-2 text-xs text-destructive">{{ error }}</p>
  </div>
</template>
