<script setup lang="ts">
import { FilePlus2, Menu, Printer, Send } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import type { Vendas } from '@/types/schemas';
import type { Table } from '@tanstack/vue-table';
import { deletarVenda, editarVenda, emitirNotaFiscalVenda, enviarComprovanteVenda, estornarVenda, gerarCupomVenda, openModalFaturarVenda } from '../ActionsVendas';
import { VendaRepository } from '@/repositories/venda-repository';
import { useUiStore } from '@/stores/ui/uiStore'
const ui = useUiStore()
const can = (action: string) => ui.can?.(action) ?? true
const { data, fiscalTypes } = defineProps<{
    data: Vendas,
    table: Table<Vendas>
    fiscalTypes?: { nfe: boolean; nfce: boolean }
}>()

async function printCupom(id: number) {
    try {
        await VendaRepository.printCupom(id)
    } catch (error) {
        console.log(error)
    }
}
</script>

<template>
    <div class="operations-workspace">
        <DropdownMenu>
            <DropdownMenuTrigger as-child>
                <Button variant="default" class="w-8 h-8 p-0 text-white" v-tooltip="'Opções'">
                    <span class="sr-only">Abrir opções</span>
                    <Menu class="w-4 h-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem v-if="can('vendas:editar') && data.status !== 'FATURADO'" @click="editarVenda(data.id!)">
                    <i class="fa-regular fa-pen-to-square mr-1"></i>
                    Editar
                </DropdownMenuItem>
                <DropdownMenuItem v-if="can('vendas:exportar')" @click="gerarCupomVenda(data.id!)">
                    <i class="fa-regular fa-file-pdf mr-1"></i>
                    Cupom PDF
                </DropdownMenuItem>
                <DropdownMenuItem v-if="can('vendas:imprimir')" @click="printCupom(data.id!)">
                    <Printer />
                    Imprimir
                </DropdownMenuItem>
                <DropdownMenuItem v-if="can('vendas:exportar') && can('whatsapp:enviar_mensagem')" @click="enviarComprovanteVenda(data)">
                    <Send class="w-4 h-4 mr-1" />
                    Enviar comprovante
                </DropdownMenuItem>
                <DropdownMenuItem @click="openModalFaturarVenda(data.id!)" v-if="can('vendas:faturar') && data.status !== 'FATURADO'">
                    <i class="fa-solid fa-dollar-sign mr-1"></i>
                    Faturar
                </DropdownMenuItem>
                <DropdownMenuItem v-if="can('notas_fiscais:emitir') && data.status === 'FATURADO' && !data.NotaFiscals?.length && fiscalTypes?.nfce" @click="emitirNotaFiscalVenda(data.id!, 'NFCE')">
                    <FilePlus2 class="w-4 h-4 mr-1" />
                    Emitir NFC-e
                </DropdownMenuItem>
                <DropdownMenuItem v-if="can('notas_fiscais:emitir') && data.status === 'FATURADO' && !data.NotaFiscals?.length && fiscalTypes?.nfe" @click="emitirNotaFiscalVenda(data.id!, 'NFE')">
                    <FilePlus2 class="w-4 h-4 mr-1" />
                    Emitir NF-e
                </DropdownMenuItem>
                <DropdownMenuItem @click="estornarVenda(data.id!)" v-if="can('vendas:estornar') && data.status === 'FATURADO'">
                    <i class="fa-regular fa-square-minus mr-1"></i>
                    Estornar
                </DropdownMenuItem>
                <DropdownMenuSeparator v-if="data.status !== 'FATURADO'" />
                <DropdownMenuItem v-if="can('vendas:excluir') && data.status !== 'FATURADO'" class="text-red-500"
                    @click="deletarVenda(data.id!)">
                    <i class="fa-regular fa-trash-can mr-1"></i>
                    Excluir
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    </div>
</template>
