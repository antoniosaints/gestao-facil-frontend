<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import ModalView from '@/components/formulario/ModalView.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { currencyMaskOptions } from '@/lib/imaska'
import { vMaska } from '@/lib/maska'
import { ArrowRight, Pencil } from 'lucide-vue-next'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useContasFinanceirasStore } from '@/stores/lancamentos/useContasFinanceiras'
import type { ContaFinanceiraSaldoAtualResponse, ContasFinanceiro } from '@/types/schemas'
import { formatToNumberValue } from '@/utils/formatters'
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'

const open = defineModel<boolean>('open', { default: false })

const props = defineProps<{
  conta: ContasFinanceiro | null
}>()

const emit = defineEmits<{
  completed: []
}>()

const toast = useToast()
const contasStore = useContasFinanceirasStore()
const loading = ref(false)
const loadingContext = ref(false)
const contexto = ref<ContaFinanceiraSaldoAtualResponse | null>(null)
const form = ref({
  saldoInformado: '',
  modo: 'LANCAR_FINANCEIRO' as 'LANCAR_FINANCEIRO' | 'AJUSTE_INTERNO',
  data: new Date() as Date | string,
  descricao: '',
})

const title = computed(() => `Ajustar saldo • ${props.conta?.nome || 'Conta financeira'}`)
const saldoAtualSistema = computed(() => Number(contexto.value?.resumo.saldoAtual || 0))
const saldoInformado = computed(() =>
  formatToNumberValue(form.value.saldoInformado.replace(/\./g, '')),
)
const saldoValido = computed(
  () =>
    /\d/.test(form.value.saldoInformado) &&
    Number.isFinite(saldoInformado.value) &&
    saldoInformado.value >= 0,
)
const diferencaCentavos = computed(
  () => Math.round(saldoInformado.value * 100) - Math.round(saldoAtualSistema.value * 100),
)
const financeiro = computed(() => form.value.modo === 'LANCAR_FINANCEIRO')
const dataValida = computed(
  () =>
    !financeiro.value ||
    (!!form.value.data && Number.isFinite(new Date(form.value.data).getTime())),
)
const podeConfirmar = computed(
  () =>
    !!contexto.value &&
    !loadingContext.value &&
    !loading.value &&
    saldoValido.value &&
    diferencaCentavos.value !== 0 &&
    dataValida.value,
)
const efeito = computed(() => {
  if (!saldoValido.value) return 'Informe o saldo para ver a diferença.'
  if (!diferencaCentavos.value) return 'Os saldos são iguais. Nenhum ajuste necessário.'
  if (!financeiro.value) return 'Ajuste interno'
  return diferencaCentavos.value > 0 ? 'Receita de ajuste' : 'Despesa de ajuste'
})

function selecionarSaldo(event: FocusEvent) {
  if (event.target instanceof HTMLInputElement) event.target.select()
}

let consulta = 0
async function loadContexto() {
  const atual = ++consulta
  contexto.value = null
  loadingContext.value = false
  if (!open.value || !props.conta?.id) return

  try {
    loadingContext.value = true
    const response = await LancamentosRepository.getContaFinanceiraSaldoAtual(props.conta.id)
    if (atual !== consulta) return
    contexto.value = response.data
    form.value.saldoInformado = Number(response.data.resumo.saldoAtual ?? 0).toLocaleString(
      'pt-BR',
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      },
    )
    form.value.data = new Date()
    form.value.descricao = ''
    form.value.modo = 'LANCAR_FINANCEIRO'
  } catch (error: any) {
    if (atual !== consulta) return
    toast.error(
      error?.response?.data?.message || 'Não foi possível carregar o saldo atual da conta.',
    )
  } finally {
    if (atual === consulta) loadingContext.value = false
  }
}

async function submit() {
  if (!props.conta?.id) {
    toast.error('Conta financeira não informada.')
    return
  }

  if (!podeConfirmar.value) return

  try {
    loading.value = true
    await LancamentosRepository.ajustarSaldoContaFinanceira({
      contaFinanceiraId: Number(props.conta.id),
      saldoInformado: saldoInformado.value,
      modo: form.value.modo,
      data:
        form.value.modo === 'LANCAR_FINANCEIRO'
          ? new Date(form.value.data).toISOString()
          : undefined,
      descricao: financeiro.value ? form.value.descricao.trim() || undefined : undefined,
    })

    toast.success(
      form.value.modo === 'LANCAR_FINANCEIRO'
        ? 'Saldo ajustado com lançamento financeiro.'
        : 'Saldo ajustado internamente com sucesso.',
    )

    contasStore.updateTable()
    open.value = false
    emit('completed')
  } catch (error: any) {
    console.log(error)
    toast.error(error?.response?.data?.message || 'Erro ao ajustar o saldo da conta.')
  } finally {
    loading.value = false
  }
}

watch([open, () => props.conta?.id], loadContexto, { immediate: true })
</script>

<template>
  <ModalView
    v-model:open="open"
    :title="title"
    size="xl"
    content-class="operations-dialog gap-0"
    header-class="shrink-0 px-4 pt-5 text-left sm:px-6"
    body-class="overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
    description="Digite o saldo do extrato para calcular a diferença."
  >
    <p v-if="loadingContext" role="status" class="py-6 text-center text-sm text-muted-foreground">
      Consultando saldo…
    </p>
    <div v-else-if="!contexto" class="space-y-3 text-center text-sm">
      <p role="alert">Não foi possível consultar o saldo da conta.</p>
      <Button type="button" variant="outline" @click="loadContexto">Tentar novamente</Button>
    </div>
    <div v-else class="space-y-5 text-sm">
      <div>
        <label for="saldo-real-informado" class="mb-2 block font-semibold"
          >Qual é o saldo real da conta?</label
        >
        <div class="relative">
          <Input
            id="saldo-real-informado"
            v-model="form.saldoInformado"
            v-maska="currencyMaskOptions"
            class="h-14 rounded-xl border-primary/60 bg-background pl-12 pr-11 text-2xl font-semibold tabular-nums focus:ring-2 focus:ring-primary/25"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            placeholder="0,00"
            :disabled="loading"
            @focus="selecionarSaldo"
          />
          <span
            aria-hidden="true"
            class="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base font-medium text-muted-foreground"
            >R$</span
          >
          <Pencil
            aria-hidden="true"
            class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-primary"
          />
        </div>
      </div>
      <section
        aria-label="Prévia do ajuste"
        aria-live="polite"
        aria-atomic="true"
        class="rounded-xl border bg-muted/40 px-4 py-3 tabular-nums"
      >
        <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div>
            <p class="text-xs text-muted-foreground">Saldo atual</p>
            <p class="mt-1 break-words text-base font-semibold sm:text-xl">
              {{ privateCurrency(saldoAtualSistema) }}
            </p>
          </div>
          <ArrowRight class="size-5 text-muted-foreground" aria-hidden="true" />
          <div class="text-right">
            <p class="text-xs text-muted-foreground">Após o ajuste</p>
            <p class="mt-1 break-words text-base font-semibold sm:text-xl">
              {{ saldoValido ? privateCurrency(saldoInformado) : '—' }}
            </p>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap items-center justify-between gap-1 border-t pt-3">
          <span
            :class="
              saldoValido && diferencaCentavos ? 'font-medium' : 'text-xs text-muted-foreground'
            "
            >{{ efeito }}</span
          >
          <strong
            v-if="saldoValido && diferencaCentavos"
            :class="
              diferencaCentavos > 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-700 dark:text-rose-400'
            "
          >
            {{ diferencaCentavos > 0 ? '+' : '−' }}
            {{ privateCurrency(Math.abs(diferencaCentavos) / 100) }}
          </strong>
        </div>
      </section>
      <details class="text-xs text-muted-foreground">
        <summary class="cursor-pointer font-medium">Ver entradas e saídas realizadas</summary>
        <div class="mt-2 flex flex-wrap justify-between gap-2">
          <span
            >Entradas {{ privateCurrency(Number(contexto.resumo.entradasRealizadas || 0)) }}</span
          >
          <span>Saídas {{ privateCurrency(Number(contexto.resumo.saidasRealizadas || 0)) }}</span>
        </div>
      </details>
      <fieldset :disabled="loading">
        <legend class="mb-2 font-medium">Como registrar o ajuste?</legend>
        <div class="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          <label
            v-for="opcao in [
              { valor: 'LANCAR_FINANCEIRO', nome: 'Lançar no financeiro' },
              { valor: 'AJUSTE_INTERNO', nome: 'Ajuste interno' },
            ]"
            :key="opcao.valor"
            class="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md px-2 text-center text-xs font-medium focus-within:ring-2 focus-within:ring-ring sm:text-sm"
            :class="
              form.modo === opcao.valor
                ? 'bg-background text-primary shadow-sm'
                : 'text-muted-foreground'
            "
          >
            <input
              type="radio"
              v-model="form.modo"
              :value="opcao.valor"
              name="modo-ajuste"
              class="shrink-0 accent-primary"
            />
            {{ opcao.nome }}
          </label>
        </div>
        <p class="mt-2 text-xs text-muted-foreground">
          {{
            financeiro
              ? 'A diferença será registrada como receita ou despesa no financeiro.'
              : 'O saldo base será alterado sem criar um lançamento financeiro.'
          }}
        </p>
      </fieldset>
      <div v-if="financeiro" class="grid gap-3 sm:grid-cols-[12rem_1fr]">
        <div>
          <label class="mb-1 block font-medium">Data do ajuste</label>
          <Calendarpicker
            v-model="form.data"
            :teleport="true"
            :required="true"
            :disabled="loading"
          />
          <p v-if="!dataValida" class="mt-1 text-xs text-destructive">Informe a data do ajuste.</p>
        </div>
        <div>
          <label for="descricao-ajuste" class="mb-1 block font-medium"
            >Descrição <span class="text-xs text-muted-foreground">(opcional)</span></label
          >
          <Input
            id="descricao-ajuste"
            v-model="form.descricao"
            :disabled="loading"
            placeholder="Ex. Conferência do extrato"
          />
        </div>
      </div>
    </div>
    <template #footer>
      <div class="flex justify-end gap-2">
        <Button type="button" variant="outline" :disabled="loading" @click="open = false"
          >Cancelar</Button
        >
        <Button type="button" :disabled="!podeConfirmar" @click="submit">{{
          loading ? 'Ajustando...' : 'Confirmar ajuste'
        }}</Button>
      </div>
    </template>
  </ModalView>
</template>
