<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Tabela from '../../src/pages/servicos/os/tabela/Tabela.vue'
import ModalFaturarOs from '../../src/pages/servicos/os/ModalFaturarOs.vue'
import http from '../../src/utils/axios'
import { formatCurrencyBR } from '../../src/utils/formatters'
import { colorTheme, setThemeCustomization } from '../../src/utils/theme'
defineProps<{ defaults: { banco: string; categoria: string } }>()
const state = ref<any>(null)
const loading = ref(false)
async function conferir() { loading.value = true; try { state.value = (await http.get('/qa/verificacao')).data } finally { loading.value = false } }
colorTheme.value = 'light'; document.documentElement.classList.remove('dark'); setThemeCustomization()
onMounted(conferir)
</script>
<template>
  <main class="operations-workspace mx-auto max-w-[1440px] space-y-5 p-6">
    <header class="space-y-2"><p class="text-xs text-muted-foreground">QA isolado · Banco descartável · Somente dados sintéticos</p><h1 class="text-2xl font-bold">Ordens de serviço</h1><p class="text-sm">Faturamento individual e em massa pelos componentes e endpoints reais.</p></header>
    <section aria-label="Padrões de faturamento" class="rounded-lg border bg-card p-4 text-sm"><p>Conta padrão: <strong>{{ defaults.banco }}</strong></p><p>Categoria padrão: <strong>{{ defaults.categoria }}</strong></p><p>Geração automática do financeiro: <strong>Ativa</strong></p></section>
    <Tabela />
    <section class="space-y-3 rounded-lg border bg-card p-4" aria-label="Verificação do financeiro persistido">
      <div class="flex items-center justify-between gap-3"><h2 class="font-semibold">Financeiro persistido no banco de QA</h2><button type="button" class="rounded-md border px-3 py-2 text-sm" :disabled="loading" @click="conferir">Conferir financeiro</button></div>
      <div v-if="state" class="overflow-x-auto"><table class="w-full text-left text-sm"><thead><tr class="border-b"><th class="p-2">OS</th><th class="p-2">Situação</th><th class="p-2">Lançamentos</th><th class="p-2">Valor</th><th class="p-2">Conta</th><th class="p-2">Categoria</th></tr></thead><tbody><tr v-for="o in state.ordens" :key="o.id" class="border-b"><td class="p-2">{{ o.descricao }}</td><td class="p-2">{{ o.status }}</td><td class="p-2">{{ o.lancamentos.length }}</td><td class="p-2">{{ formatCurrencyBR(o.lancamentos.reduce((s: number, l: any) => s + Number(l.valorTotal), 0)) }}</td><td class="p-2">{{ o.lancamentos[0]?.ContasFinanceiro?.nome || '—' }}</td><td class="p-2">{{ o.lancamentos[0]?.categoria?.nome || '—' }}</td></tr></tbody></table></div>
    </section>
    <ModalFaturarOs />
  </main>
</template>
