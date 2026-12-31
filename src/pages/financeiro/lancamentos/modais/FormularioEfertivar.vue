<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import { financialDateInput, financialDatePayload } from '@/utils/financialDate'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import ModalView from '@/components/formulario/ModalView.vue'
import Select2Ajax from '@/components/formulario/Select2Ajax.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import type { MetodoPagamentoFinanceiro } from '@/types/schemas'
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { formatToNumberValue } from '@/utils/formatters'
import { moneyMaskOptions } from '@/lib/imaska'
import { vMaska } from '@/lib/maska'

const store = useLancamentosStore()
const toast = useToast()

interface pagarParcela {
  dataPagamento: Date
  metodoPagamento: MetodoPagamentoFinanceiro
  contaPagamento: number | null
  valorRecebido: string
  novoVencimento: Date | null
  criarSaldoPendente: boolean
}

const data = ref<pagarParcela>({
  dataPagamento: financialDateInput(),
  metodoPagamento: 'PIX',
  contaPagamento: null,
  valorRecebido: '',
  novoVencimento: null,
  criarSaldoPendente: false,
})

const vinculadoCartao = computed(() => Boolean(store.cartaoParcelaEfetivar))
const enviando = ref(false)
const valorOriginal = computed(() => Number(store.valorParcelaEfetivar || 0))
const valorRecebido = computed(() => formatToNumberValue(data.value.valorRecebido || 0))
const saldoPendente = computed(() => Math.max(0, valorOriginal.value - valorRecebido.value))
const pagamentoParcial = computed(() => saldoPendente.value > 0.004)

watch(
  () => store.openModalEfetivar,
  (open) => {
    if (!open) return
    data.value = {
      dataPagamento: financialDateInput(),
      metodoPagamento: 'PIX',
      contaPagamento: store.contaFinanceiraParcelaEfetivar,
      valorRecebido: valorOriginal.value.toFixed(2).replace('.', ','),
      novoVencimento: null,
      criarSaldoPendente: false,
    }
  },
)

const emit = defineEmits(['success'])

async function submit() {
  if (enviando.value) return
  try {
    if (!store.idMutation) return toast.error('Nenhuma parcela selecionada')
    enviando.value = true
    await LancamentosRepository.pagarParcela(store.idMutation, {
      dataPagamento: financialDatePayload(data.value.dataPagamento),
      metodoPagamento: data.value.metodoPagamento,
      contaPagamento: data.value.contaPagamento,
      valorRecebido: valorRecebido.value,
      criarSaldoPendente: vinculadoCartao.value ? pagamentoParcial.value : data.value.criarSaldoPendente,
      novoVencimento: !vinculadoCartao.value && data.value.criarSaldoPendente
        ? data.value.novoVencimento ? financialDatePayload(data.value.novoVencimento) : undefined
        : undefined,
    })
    toast.success('Parcela efetivada com sucesso!')
    store.cartaoParcelaEfetivar = null
    store.openModalEfetivar = false
    store.idMutation = null
    store.valorParcelaEfetivar = null
    store.contaFinanceiraParcelaEfetivar = null
    store.updateTable()
    emit('success', true)
  } catch (error: any) {
    console.log(error)
    toast.error(error?.response?.data?.message || 'Erro ao efetivar a parcela')
  } finally {
    enviando.value = false
  }
}

function closeModal() {
  if (enviando.value) return
  store.cartaoParcelaEfetivar = null
  store.idMutation = null
  store.valorParcelaEfetivar = null
  store.contaFinanceiraParcelaEfetivar = null
  store.openModalEfetivar = false
}
</script>

<template>
  <ModalView
    :open="store.openModalEfetivar"
    @update:open="(open: boolean) => { if (!enviando) store.openModalEfetivar = open }"
    title="Efetivar parcela"
    :description="vinculadoCartao ? 'O valor pago será abatido da fatura do cartão.' : 'Registre o recebimento integral ou parcial da parcela'"
    size="md"
  >
    <form @submit.prevent="submit">
      <fieldset :disabled="enviando" class="min-w-0">
      <div class="grid grid-cols-1 gap-2 px-4">
        <div>
          <label class="block text-sm font-medium mb-1" for="efetivar-valor">{{ vinculadoCartao ? 'Valor pago' : 'Valor recebido' }}</label>
          <div class="flex gap-2">
            <Input
              id="efetivar-valor"
              v-model="data.valorRecebido"
              v-maska="moneyMaskOptions"
              type="text"
              inputmode="decimal"
              placeholder="0,00"
            />
            <Button
              v-if="pagamentoParcial && !vinculadoCartao"
              type="button"
              variant="outline"
              class="shrink-0"
              :class="
                data.criarSaldoPendente ? 'border-amber-500 text-amber-700 dark:text-amber-300' : ''
              "
              @click="data.criarSaldoPendente = !data.criarSaldoPendente"
            >
              {{ data.criarSaldoPendente ? 'Saldo pendente' : 'Lançar restante' }}
            </Button>
          </div>
          <div class="mt-1 flex justify-between text-xs text-muted-foreground">
            <span>Valor da parcela: {{ privateCurrency(valorOriginal) }}</span>
            <span :class="pagamentoParcial ? 'text-amber-600 dark:text-amber-400 font-medium' : ''">
              {{
                pagamentoParcial
                  ? `Parcial · saldo ${privateCurrency(saldoPendente)}`
                  : 'Quitação total'
              }}
            </span>
          </div>
        </div>
        <div
          v-if="pagamentoParcial && data.criarSaldoPendente && !vinculadoCartao"
          class="rounded-lg border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-900 dark:bg-amber-950/20"
        >
          <label class="block text-sm font-medium mb-1">Vencimento do saldo pendente</label>
          <Calendarpicker :required="true" :teleport="true" v-model="data.novoVencimento" />
          <p class="mt-1 text-xs text-muted-foreground">
            Será criada uma nova parcela de {{ privateCurrency(saldoPendente) }}.
          </p>
        </div>
        <p v-if="vinculadoCartao" class="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground" role="status">
          {{ store.cartaoParcelaEfetivar?.paga ? 'Esta fatura já foi paga. A efetivação não gera outra saída de dinheiro.' : pagamentoParcial ? 'O restante continuará vinculado à mesma fatura, com o vencimento original. A conta da compra será preservada.' : 'Este pagamento reduz o saldo da fatura. A conta da compra será preservada.' }}
        </p>
        <div>
          <label class="block text-sm font-medium mb-1" for="efetivar-data"> Data efetivação </label>
          <Calendarpicker id="efetivar-data" :required="true" :teleport="true" v-model="data.dataPagamento" />
        </div>
        <div>
          <label class="block text-sm font-medium mb-1" for="contasFinanceiroId">{{ vinculadoCartao ? 'Conta de saída do pagamento' : 'Conta' }}</label>
          <Select2Ajax
            id="contasFinanceiroId"
            v-model="data.contaPagamento"
            url="lancamentos/contas/select2"
          />
        </div>
        <div>
          <label class="block text-sm font-medium mb-1" for="efetivar-metodo"> Método de pagamento </label>
          <Select v-model="data.metodoPagamento">
            <SelectTrigger id="efetivar-metodo">
              <SelectValue placeholder="Selecione o metodo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PIX"> PIX </SelectItem>
              <SelectItem value="BOLETO"> Boleto </SelectItem>
              <SelectItem value="DINHEIRO"> Dinheiro </SelectItem>
              <SelectItem value="DEBITO"> Débito </SelectItem>
              <SelectItem value="CREDITO"> Crédito </SelectItem>
              <SelectItem value="TRANSFERENCIA"> Transferência </SelectItem>
              <SelectItem value="CHEQUE"> Cheque </SelectItem>
              <SelectItem value="GATEWAY"> Gateway </SelectItem>
              <SelectItem value="OUTRO"> Outro </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="flex flex-wrap gap-2 justify-end mt-4">
          <Button type="button" @click="closeModal" variant="secondary"> Fechar </Button>
          <Button class="bg-blue-500 dark:bg-blue-900 hover:bg-blue-700 dark:text-white">
            {{ enviando ? 'Registrando…' : 'Registrar' }}
          </Button>
        </div>
      </div>
      </fieldset>
    </form>
  </ModalView>
</template>
