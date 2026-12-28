<script setup lang="ts">
import { ref } from 'vue'
import { Button } from '../../src/components/ui/button'
import { useConfirm } from '../../src/composables/useConfirm'
import ModalView from '../../src/components/formulario/ModalView.vue'
import ModalDialog from '../../src/modofacil/components/ModalDialog.vue'

const busy = ref(false),
  nested = ref(false),
  easy = ref(false)
const executadas = ref<number[][]>([])
const selecionadas = ref([81, 82, 83])
async function estornar(lote = false) {
  if (busy.value) return
  const ids = lote ? selecionadas.value.filter((id) => id !== 83) : [81]
  if (!ids.length) return
  busy.value = true
  try {
    const confirmed = await useConfirm().confirm({
      variant: 'alert-dialog',
      title: lote ? 'Estornar parcelas' : 'Estornar parcela',
      message: lote
        ? `Deseja estornar ${ids.length} parcelas pagas entre ${selecionadas.value.length} selecionadas? Elas voltarão a ficar pendentes. A parcela não paga será ignorada.`
        : 'Deseja estornar o pagamento desta parcela? Ela voltará a ficar pendente.',
      confirmText: lote ? 'Estornar parcelas' : 'Estornar parcela',
    })
    if (confirmed) executadas.value.push([...ids])
  } finally {
    busy.value = false
  }
}
function estornarModoFacil() {
  executadas.value.push([91])
  easy.value = false
}
</script>

<template>
  <section class="operations-workspace space-y-4">
    <h1 class="text-xl font-semibold">Estornos · prévia sem gravações</h1>
    <p class="text-sm text-muted-foreground">
      Operações simuladas localmente. Nenhuma cobrança, parcela ou saldo real será alterado.
    </p>
    <div class="flex flex-wrap gap-2">
      <Button :disabled="busy" data-testid="estorno-individual" @click="estornar()"
        >Estornar parcela</Button
      >
      <Button :disabled="busy" data-testid="estorno-lote" @click="estornar(true)"
        >Estornar selecionadas</Button
      >
      <Button variant="outline" @click="nested = true">Abrir detalhe</Button>
      <Button variant="outline" @click="easy = true">Modo Fácil</Button>
    </div>
    <p role="status" data-testid="estornos-executados">
      Estornos executados: {{ executadas.length }}
    </p>
    <p class="text-sm">Selecionadas: {{ selecionadas.join(', ') }}</p>
    <ModalView
      v-model:open="nested"
      title="Detalhes do lançamento"
      description="Confira o estorno sobre um modal já aberto."
      size="lg"
    >
      <div class="p-4">
        <Button :disabled="busy" data-testid="estorno-detalhe" @click="estornar()"
          >Estornar pagamento no detalhe</Button
        >
      </div>
    </ModalView>
    <ModalDialog
      v-if="easy"
      title="Confirmar estorno do pagamento"
      confirmation
      danger
      @close="easy = false"
    >
      <p>Parcela 2 · R$ 100,00. O pagamento voltará a ficar pendente.</p>
      <template #footer
        ><Button variant="outline" @click="easy = false">Voltar</Button
        ><Button variant="destructive" @click="estornarModoFacil"
          >Confirmar estorno do pagamento</Button
        ></template
      >
    </ModalDialog>
  </section>
</template>
