<script setup lang="ts">
import Calendarpicker from '@/components/formulario/calendarpicker.vue'

import { computed, ref, watch } from 'vue'
import { CirclePlus } from 'lucide-vue-next'
import { useToast } from 'vue-toastification'

import ModalView from '@/components/formulario/ModalView.vue'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { moneyMaskOptions } from '@/lib/imaska'
import { formatToNumberValue } from '@/utils/formatters'
import { vMaska } from '@/lib/maska'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ContaRepository } from '@/repositories/conta-repository'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'saved'): void
}>()

const toast = useToast()

const contaId = ref<number | null>(null)
const contaLabel = ref('')
const valor = ref<number | string | null>(null)
const descricao = ref('')
const vencimento = ref('')
const status = ref<'PAGO' | 'PENDENTE'>('PAGO')
const renovarConta = ref(true)
const saving = ref(false)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    contaId.value = null
    contaLabel.value = ''
    valor.value = null
    descricao.value = ''
    vencimento.value = ''
    status.value = 'PAGO'
    renovarConta.value = true
  },
)

const podeSalvar = computed(() => !!contaId.value && !!valor.value && formatToNumberValue(valor.value) > 0)

async function salvar() {
  if (!podeSalvar.value) {
    toast.error('Selecione o assinante e informe um valor válido.')
    return
  }
  try {
    saving.value = true
    const res = await ContaRepository.criarFaturaManualAdmin({
      contaId: Number(contaId.value),
      valor: formatToNumberValue(valor.value || 0),
      descricao: descricao.value.trim() || undefined,
      vencimento: vencimento.value || undefined,
      status: status.value,
      renovarConta: status.value === 'PAGO' ? renovarConta.value : false,
    })
    toast.success(res.message || 'Fatura lançada com sucesso.')
    emit('saved')
    emit('update:open', false)
  } catch (error: any) {
    toast.error(error?.response?.data?.message || 'Não foi possível lançar a fatura.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <ModalView
    :open="open"
    :icon="CirclePlus"
    title="Nova fatura manual"
    description="Registre um pagamento feito por fora do sistema para um assinante."
    size="lg"
    @update:open="emit('update:open', $event)"
  >
    <div class="space-y-4 px-4">
      <div class="space-y-1.5">
        <Label>Assinante</Label>
        <Select2Ajax
          v-model="contaId"
          v-model:label="contaLabel"
          url="/admin/faturas/contas/select2"
          placeholder="Buscar assinante por nome ou e-mail..."
          allow-clear
        />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1.5">
          <Label>Valor (R$)</Label>
          <Input
            :model-value="valor ?? ''"
            v-maska="moneyMaskOptions"
            type="text"
            inputmode="decimal"
            placeholder="0,00"
            @update:model-value="valor = $event === '' ? null : String($event)"
          />
        </div>
        <div class="space-y-1.5">
          <Label>Data do pagamento / vencimento</Label>
          <Calendarpicker :required="false" v-model="vencimento" model-type="yyyy-MM-dd" />
        </div>
      </div>

      <div class="space-y-1.5">
        <Label>Descrição (opcional)</Label>
        <Input v-model="descricao" placeholder="Ex.: Mensalidade paga via PIX direto" />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-1.5">
          <Label>Status</Label>
          <Select v-model="status">
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PAGO">Paga (registra ganho)</SelectItem>
              <SelectItem value="PENDENTE">Pendente</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div v-if="status === 'PAGO'" class="flex items-end justify-between rounded-lg border p-3">
          <div>
            <Label class="text-sm">Renovar assinatura</Label>
            <p class="text-xs text-muted-foreground">Estende o vencimento (+1 ciclo).</p>
          </div>
          <Switch :model-value="renovarConta" @update:model-value="renovarConta = $event" />
        </div>
      </div>

      <div class="flex flex-wrap justify-end gap-2 border-t pt-4">
        <Button variant="outline" @click="emit('update:open', false)">Cancelar</Button>
        <Button :disabled="!podeSalvar || saving" @click="salvar">Lançar fatura</Button>
      </div>
    </div>
  </ModalView>
</template>
