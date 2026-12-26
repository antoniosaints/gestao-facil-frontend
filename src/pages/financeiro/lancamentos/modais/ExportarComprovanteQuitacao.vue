<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { isAxiosError } from 'axios'
import { FileDown } from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import ModalView from '@/components/formulario/ModalView.vue'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { LancamentosRepository } from '@/repositories/lancamento-repository'

const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{ lancamentoId: number; parcelaId?: number; descricao: string }>()
const toast = useToast()
const id = useId()
const formato = ref<'A4' | '80mm'>('A4')
const mensagem = ref('')
const exporting = ref(false)
const modalOpen = computed({
  get: () => open.value,
  set: (value) => {
    if (!exporting.value) open.value = value
  },
})
watch(open, (value) => {
  if (value) mensagem.value = ''
})

async function exportar() {
  if (exporting.value || !props.lancamentoId || mensagem.value.trim().length > 2000) return
  exporting.value = true
  const target = { ...props }
  const paper = formato.value
  try {
    const { data } = await LancamentosRepository.exportarComprovanteQuitacao(
      target.lancamentoId,
      { formato: paper, mensagem: mensagem.value.trim() || undefined },
      target.parcelaId,
    )
    const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }))
    try {
      const link = document.createElement('a')
      link.href = url
      link.download = `comprovante-${target.parcelaId ? `parcela-${target.parcelaId}` : `lancamento-${target.lancamentoId}`}-${paper}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
    } finally {
      URL.revokeObjectURL(url)
    }
    toast.success('Comprovante de quitação exportado.')
    open.value = false
  } catch (error) {
    let message = 'Não foi possível exportar o comprovante. Tente novamente.'
    if (isAxiosError(error)) {
      let body = error.response?.data
      if (body instanceof Blob) {
        try {
          body = JSON.parse(await body.text())
        } catch {
          body = null
        }
      }
      if (typeof body?.message === 'string') message = body.message
    }
    toast.error(message)
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <ModalView
    v-model:open="modalOpen"
    title="Exportar comprovante de quitação"
    description="Gere um PDF com os dados da empresa e os pagamentos registrados."
    size="lg"
  >
    <form class="space-y-5 px-4 pb-2" @submit.prevent="exportar">
      <div class="space-y-1">
        <p class="break-words text-sm font-semibold">{{ descricao }}</p>
        <p class="text-xs text-muted-foreground">
          {{
            parcelaId
              ? 'Inclui somente a quitação desta parcela.'
              : 'Inclui somente as parcelas quitadas. Se houver parcelas em aberto, o PDF indica quitação parcial.'
          }}
        </p>
      </div>
      <fieldset :disabled="exporting" class="space-y-4">
        <legend class="mb-2 text-sm font-medium">Formato do PDF</legend>
        <RadioGroup v-model="formato" class="grid grid-cols-2 gap-3" :disabled="exporting">
          <Label
            :for="`${id}-a4`"
            class="flex cursor-pointer items-center gap-3 rounded-md border p-3"
          >
            <RadioGroupItem :id="`${id}-a4`" value="A4" />
            <span
              >A4<span class="mt-1 block text-xs font-normal text-muted-foreground"
                >Folha padrão</span
              ></span
            >
          </Label>
          <Label
            :for="`${id}-80`"
            class="flex cursor-pointer items-center gap-3 rounded-md border p-3"
          >
            <RadioGroupItem :id="`${id}-80`" value="80mm" />
            <span
              >80 mm<span class="mt-1 block text-xs font-normal text-muted-foreground"
                >Cupom térmico</span
              ></span
            >
          </Label>
        </RadioGroup>
        <div class="space-y-2">
          <Label :for="`${id}-mensagem`"
            >Mensagem no comprovante
            <span class="font-normal text-muted-foreground">(opcional)</span></Label
          >
          <Textarea
            :id="`${id}-mensagem`"
            v-model="mensagem"
            :maxlength="2000"
            :disabled="exporting"
            :rows="4"
            placeholder="Digite a mensagem que deseja incluir no PDF."
          />
          <p class="text-right text-xs text-muted-foreground">{{ mensagem.length }}/2000</p>
        </div>
      </fieldset>
      <div class="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" :disabled="exporting" @click="modalOpen = false"
          >Cancelar</Button
        >
        <Button
          type="submit"
          :disabled="exporting || mensagem.trim().length > 2000"
          :aria-busy="exporting"
        >
          <FileDown class="h-4 w-4" />{{ exporting ? 'Gerando…' : 'Exportar PDF' }}
        </Button>
      </div>
    </form>
  </ModalView>
</template>
