<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { isAxiosError } from 'axios'
import {
  CheckCircle2,
  CircleDollarSign,
  ExternalLink,
  EyeOff,
  FileDown,
  Menu,
  Pencil,
  Settings2,
  Trash2,
  Undo2,
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useConfirm } from '@/composables/useConfirm'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useLancamentosStore } from '@/stores/lancamentos/useLancamentos'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { useUiStore } from '@/stores/ui/uiStore'
import { financialDateInput } from '@/utils/financialDate'
import { useToast } from 'vue-toastification'
import type { ParcelaListing } from './columns'
import ExportarComprovanteQuitacao from '../modais/ExportarComprovanteQuitacao.vue'

const props = defineProps<{ data: ParcelaListing }>()
const store = useLancamentosStore()
const cobrancas = useCobrancasFinanceirasStore()
const ui = useUiStore()
const can = (action: string) => ui.can?.(`financeiro:${action}`) ?? true
const toast = useToast()
const busy = ref(false)
const comprovanteOpen = ref(false)
const paga = computed(() => props.data.pago ?? props.data.status === 'PAGO')
const ignorada = computed(() => props.data.ignoradoParcela ?? props.data.ignorado)
const linkCobranca = computed(
  () => props.data.CobrancasFinanceiras?.find((item) => item.externalLink)?.externalLink,
)

function efetivar() {
  if (!can('efetivar_financeiro') || busy.value || paga.value) return
  store.idMutation = props.data.id
  store.cartaoParcelaEfetivar = props.data.cartaoVinculo?.fatura ?? null
  store.valorParcelaEfetivar = Number(props.data.valor)
  store.contaFinanceiraParcelaEfetivar =
    props.data.contasFinanceiroId ?? props.data.contaFinanceira ?? null
  store.openModalEfetivar = true
}

function editar() {
  if (!can('editar_financeiro') || busy.value || paga.value) return
  store.idMutation = props.data.id
  store.formParcela = {
    valor: props.data.valor,
    vencimento: financialDateInput(props.data.vencimento),
    vencimentoOriginal: financialDateInput(props.data.vencimento),
    numero: props.data.numero,
    pago: paga.value,
    ignorado: ignorada.value,
    escopo: 'ATUAL',
  }
  store.openModalParcela = true
}

async function executar(acao: 'estornar' | 'excluir' | 'ignorar') {
  if (!can(acao === 'estornar' ? 'estornar_financeiro' : acao === 'excluir' ? 'excluir_financeiro' : 'ignorar_financeiro')) return
  if (busy.value || (acao === 'estornar' ? !paga.value : acao === 'excluir' && paga.value)) return
  busy.value = true
  const reativar = ignorada.value
  const title =
    acao === 'estornar'
      ? 'Estornar parcela'
      : acao === 'excluir'
        ? 'Excluir parcela'
        : reativar
          ? 'Reativar parcela'
          : 'Ignorar parcela'
  try {
    const confirmed = await useConfirm().confirm({
      variant: acao === 'estornar' || acao === 'excluir' ? 'alert-dialog' : 'dialog',
      title,
      message:
        acao === 'estornar'
          ? `Deseja estornar a parcela ${props.data.numero} de “${props.data.descricao}”? Ela voltará a ficar pendente.`
          : acao === 'excluir'
            ? 'Deseja excluir somente esta parcela pendente? O total do lançamento será recalculado pelas parcelas restantes.'
            : reativar
              ? 'Esta parcela voltará a compor os cálculos financeiros.'
              : 'Somente esta parcela deixará de compor os cálculos financeiros.',
      confirmText: title,
    })
    if (!confirmed) return
    if (acao === 'estornar') await LancamentosRepository.estornarParcela(props.data.id)
    else if (acao === 'excluir') await LancamentosRepository.deletarParcela(props.data.id)
    else await LancamentosRepository.atualizarIgnoradoParcela(props.data.id, !reativar)
    store.updateTable()
    toast.success(
      acao === 'estornar'
        ? 'Parcela estornada com sucesso.'
        : acao === 'excluir'
          ? 'Parcela excluída com sucesso.'
          : reativar
            ? 'Parcela reativada nos cálculos.'
            : 'Parcela ignorada nos cálculos.',
    )
  } catch (error) {
    toast.error(
      (isAxiosError(error) && error.response?.data?.message) ||
        'Não foi possível atualizar a parcela.',
    )
  } finally {
    busy.value = false
  }
}

function gerarCobranca() {
  if (busy.value || paga.value || !ui.canCreateCharge || props.data.CobrancasFinanceiras?.length)
    return
  cobrancas.openSave(
    { id: props.data.id, tipo: 'parcela', valor: Number(props.data.valor) },
    props.data.clienteId ?? null,
  )
}
</script>

<template>
  <div class="operations-workspace inline-flex items-center justify-end">
    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button
          variant="default"
          class="h-8 w-8 p-0 text-white"
          :disabled="busy"
          :aria-label="`Ações da parcela ${data.numero} de ${data.descricao}`"
        >
          <Menu class="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem v-if="!paga && can('efetivar_financeiro')" :disabled="busy" @select="efetivar"
          ><CheckCircle2 class="mr-1 h-4 w-4" />Efetivar parcela</DropdownMenuItem
        >
        <DropdownMenuItem v-if="paga && can('estornar_financeiro')" :disabled="busy" @select="executar('estornar')"
          ><Undo2 class="mr-1 h-4 w-4" />Estornar parcela</DropdownMenuItem
        >
        <DropdownMenuItem v-if="paga && can('exportar')" :disabled="busy" @select="comprovanteOpen = true"
          ><FileDown class="mr-1 h-4 w-4" />Exportar comprovante de quitação</DropdownMenuItem
        >
        <DropdownMenuItem v-if="!paga && can('editar_financeiro')" :disabled="busy" @select="editar"
          ><Pencil class="mr-1 h-4 w-4" />Editar parcela</DropdownMenuItem
        >
        <DropdownMenuItem v-if="can('ignorar_financeiro')" :disabled="busy" @select="executar('ignorar')"
          ><EyeOff class="mr-1 h-4 w-4" />{{
            ignorada ? 'Reativar nos cálculos' : 'Ignorar nos cálculos'
          }}</DropdownMenuItem
        >
        <DropdownMenuItem
          v-if="ui.canCreateCharge && !paga && !data.CobrancasFinanceiras?.length"
          :disabled="busy"
          @select="gerarCobranca"
          ><CircleDollarSign class="mr-1 h-4 w-4" />Gerar cobrança</DropdownMenuItem
        >
        <DropdownMenuItem v-if="linkCobranca" as-child
          ><a :href="linkCobranca" target="_blank" rel="noopener noreferrer"
            ><ExternalLink class="mr-1 h-4 w-4" />Abrir cobrança</a
          ></DropdownMenuItem
        >
        <DropdownMenuItem as-child
          ><RouterLink :to="{ path: '/financeiro/detalhes', query: { id: data.lancamentoId } }"
            ><Settings2 class="mr-1 h-4 w-4" />Gerenciar lançamento</RouterLink
          ></DropdownMenuItem
        >
        <template v-if="!paga && can('excluir_financeiro')">
          <DropdownMenuSeparator />
          <DropdownMenuItem
            class="text-destructive focus:text-destructive"
            :disabled="busy"
            @select="executar('excluir')"
            ><Trash2 class="mr-1 h-4 w-4" />Excluir parcela</DropdownMenuItem
          >
        </template>
      </DropdownMenuContent>
    </DropdownMenu>
    <ExportarComprovanteQuitacao v-if="comprovanteOpen" v-model:open="comprovanteOpen"
      :lancamento-id="data.lancamentoId" :parcela-id="data.id" :descricao="data.descricao" />
  </div>
</template>
