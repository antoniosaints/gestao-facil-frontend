<script setup lang="ts">
import { Ban, Eye, Menu, Undo2 } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { CobrancaFinanceira } from '@/types/schemas'
import {
  canDeleteCharge,
  chargeDeleteConfirmation,
  isCheckoutLinkCharge,
} from '../chargeDeletionPolicy'
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import { useConfirm } from '@/composables/useConfirm'
import { LancamentosRepository } from '@/repositories/lancamento-repository'
import { useCobrancasFinanceirasStore } from '@/stores/lancamentos/useCobrancas'
import { useUiStore } from '@/stores/ui/uiStore'

const store = useCobrancasFinanceirasStore()
const uiStore = useUiStore()

const { data } = defineProps<{
  data: CobrancaFinanceira
}>()

const toast = useToast()
const deleting = ref(false)

function isRootUser() {
  return uiStore.usuarioLogged?.permissao === 'root'
}

async function cancelar(id: number) {
  if (!id) return toast.error('ID não informado!')
  const confirm = await useConfirm().confirm({
    title: 'Cancelar cobrança',
    message: 'Tem certeza que deseja cancelar esta cobrança?',
    confirmText: 'Sim, cancelar!',
  })
  if (!confirm) return
  try {
    await LancamentosRepository.cancelarCobranca(id)
    store.updateTable()
    toast.success('Cobrança cancelada com sucesso')
  } catch (error: any) {
    console.log(error)
    toast.error(error.message || 'Erro ao cancelar a cobrança')
  }
}
async function estornar(id: number) {
  if (!id) return toast.error('ID não informado!')
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Estornar cobrança',
    message: 'Tem certeza que deseja estornar esta cobrança?',
    confirmText: 'Sim, prosseguir!',
  })
  if (!confirm) return
  try {
    await LancamentosRepository.estornarCobranca(id)
    store.updateTable()
    toast.success('Cobrança estornada com sucesso')
  } catch (error: any) {
    console.log(error)
    toast.error(error.message || 'Erro ao estornar a cobrança')
  }
}
async function deletar(id: number) {
  if (deleting.value || !canDeleteCharge(data, isRootUser())) return
  if (!id) return toast.error('ID não informado!')
  const confirm = await useConfirm().confirm({
    variant: 'alert-dialog',
    title: 'Excluir cobrança',
    message: chargeDeleteConfirmation(data),
    confirmText: 'Sim, excluir!',
  })
  if (!confirm) return
  deleting.value = true
  try {
    await LancamentosRepository.deletarCobranca(id)
    store.updateTable()
    toast.success('Cobrança deletada com sucesso')
  } catch (error: any) {
    console.log(error)
    toast.error(error.response?.data?.message || error.message || 'Erro ao deletar a cobrança')
  } finally {
    deleting.value = false
  }
}

function accessLink(link: string) {
  window.open(link, '_blank')
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button variant="default" class="w-8 h-8 p-0 text-white">
        <span class="sr-only">Abrir opções</span>
        <Menu class="w-4 h-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem v-if="data.externalLink" @click="accessLink(data.externalLink!)">
        <Eye />
        Visualizar
      </DropdownMenuItem>
      <DropdownMenuItem
        v-if="data.status === 'PENDENTE' && !isCheckoutLinkCharge(data)"
        @click="cancelar(data.id!)"
      >
        <Ban />
        Cancelar
      </DropdownMenuItem>
      <DropdownMenuItem v-if="data.status === 'EFETIVADO'" @click="estornar(data.id!)">
        <Undo2 />
        Estornar
      </DropdownMenuItem>
      <DropdownMenuItem
        :disabled="deleting || !canDeleteCharge(data, isRootUser())"
        class="text-destructive focus:text-destructive"
        @click="deletar(data.id!)"
      >
        <i class="fa-regular fa-trash-can mr-1"></i>
        Excluir
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
