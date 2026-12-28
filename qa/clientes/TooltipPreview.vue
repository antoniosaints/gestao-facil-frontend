<script setup lang="ts">
import { ref } from 'vue'
import { DollarSign, Menu, Printer, Settings2 } from 'lucide-vue-next'
import { AppTooltip } from '../../src/components/ui/tooltip'
import { Button } from '../../src/components/ui/button'
import { Input } from '../../src/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '../../src/components/ui/popover'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../src/components/ui/dropdown-menu'
import ModalView from '../../src/components/formulario/ModalView.vue'
import TooltipControlsMatrix from './TooltipControlsMatrix.vue'

const valor = ref('100')
const escolhas = ref(0)
const modal = ref(false)
</script>

<template>
  <section class="space-y-5">
    <h1 class="text-xl font-semibold">Tooltips · prévia sem gravações</h1>
    <div class="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <AppTooltip text="Ações disponíveis no menu">
            <Button variant="outline" size="icon" aria-label="Ações de teste"><Menu class="size-4" /></Button>
          </AppTooltip>
        </DropdownMenuTrigger>
        <DropdownMenuContent><DropdownMenuItem @select="escolhas++">Aplicar opção</DropdownMenuItem></DropdownMenuContent>
      </DropdownMenu>
      <p aria-live="polite">Opções aplicadas: {{ escolhas }}</p>
      <Popover>
        <PopoverTrigger as-child>
          <AppTooltip text="Consultar detalhes da sessão">
            <Button variant="outline" size="icon" aria-label="Detalhes da sessão"><Settings2 class="size-4" /></Button>
          </AppTooltip>
        </PopoverTrigger>
        <PopoverContent>Detalhes disponíveis sem sair da tela.</PopoverContent>
      </Popover>
      <AppTooltip text="Confirme o pedido antes de imprimir" disabled-trigger>
        <Button disabled size="icon" aria-label="Imprimir pedido"><Printer class="size-4" /></Button>
      </AppTooltip>
      <Button variant="outline" @click="modal = true">Conferir no modal</Button>
    </div>
    <div class="max-w-xs space-y-2">
      <label for="tooltip-preview-valor" class="text-sm">Valor</label>
      <Input id="tooltip-preview-valor" v-model="valor" :icon-label="DollarSign" icon-label-title="Valor em reais" icon-label-position="left" />
    </div>
    <TooltipControlsMatrix />
    <ModalView v-model:open="modal" title="Tooltips dentro do modal" description="Confira a dica de uma ação indisponível sobre o modal." size="sm">
      <div class="p-4">
        <AppTooltip text="A fatura precisa estar aberta para esta ação" disabled-trigger>
          <Button disabled size="icon" aria-label="Ação da fatura"><Printer class="size-4" /></Button>
        </AppTooltip>
      </div>
    </ModalView>
  </section>
</template>
