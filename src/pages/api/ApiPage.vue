<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { BookOpen, Check, Copy, KeyRound, LoaderCircle, Plus, RefreshCw, ShieldCheck } from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import { useConfirm } from '@/composables/useConfirm'
import { isSupportActive } from '@/utils/supportSession'
import { ApiRepository, apiDocumentationUrl, apiIntegrationUrl, type ApiScope, type ApiToken } from '@/repositories/api-repository'
import { tokenDate, tokenDay, tokenStatus } from './tokenDisplay'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import Calendarpicker from '@/components/formulario/calendarpicker.vue'
import DataTable from '@/components/tabela/DataTable.vue'
import TokenPermissions from './TokenPermissions.vue'
import TokenActions from './TokenActions.vue'

const toast = useToast()
const { confirm } = useConfirm()
const rows = ref<ApiToken[]>([])
const scopes = ref<{ codigo: ApiScope; nome: string }[]>([])
const loading = ref(false)
const saving = ref(false)
const mutating = ref<string | null>(null)
const loadError = ref('')
const formError = ref('')
const total = ref(0)
const page = ref(1)
const totalPages = ref(1)
const search = ref('')
const refreshKey = ref(0)
const createOpen = ref(false)
const secret = ref('')
const copied = ref(false)
const nome = ref('')
const inicio = ref<Date | string | number | Date[] | null>(null)
const expira = ref<Date | string | number | Date[] | null>(null)
const selectedScopes = ref<ApiScope[]>([])
const support = isSupportActive()
const groups = computed(() => [
  { nome: 'Produtos e estoque', scopes: scopes.value.filter(scope => scope.codigo.startsWith('produtos:')) },
  { nome: 'Vendas', scopes: scopes.value.filter(scope => scope.codigo.startsWith('vendas:')) },
  { nome: 'Financeiro', scopes: scopes.value.filter(scope => scope.codigo.startsWith('financeiro:')) },
  { nome: 'Serviços', scopes: scopes.value.filter(scope => scope.codigo.startsWith('servicos:')) },
  { nome: 'Ordens de serviço', scopes: scopes.value.filter(scope => scope.codigo.startsWith('ordens-servico:')) },
])
const message = (error: unknown) => (error as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Não foi possível concluir a operação. Tente novamente.'

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const result = await ApiRepository.listar(page.value, search.value)
    rows.value = result.data
    total.value = result.total
    totalPages.value = Math.max(1, result.totalPages)
    scopes.value = result.permissoes
  } catch (error) { loadError.value = message(error) }
  finally { loading.value = false }
}
function refresh() { refreshKey.value++; void load() }
function openCreate() {
  nome.value = ''
  inicio.value = null
  const end = new Date()
  end.setDate(end.getDate() + 30)
  expira.value = end
  selectedScopes.value = []
  formError.value = ''
  createOpen.value = true
}
function toggleScope(scope: ApiScope) {
  selectedScopes.value = selectedScopes.value.includes(scope) ? selectedScopes.value.filter(value => value !== scope) : [...selectedScopes.value, scope]
}
async function create() {
  formError.value = ''
  if (nome.value.trim().length < 2 || !expira.value || Array.isArray(expira.value) || !selectedScopes.value.length) {
    formError.value = 'Informe um nome com pelo menos 2 caracteres, a data final e ao menos uma permissão.'
    return
  }
  const expiraEm = tokenDay(expira.value, true)
  const inicioEm = inicio.value && !Array.isArray(inicio.value) ? tokenDay(inicio.value) : undefined
  if (Date.parse(expiraEm) <= Math.max(Date.now(), inicioEm ? Date.parse(inicioEm) : 0)) {
    formError.value = 'A validade deve terminar após o início e no futuro.'
    return
  }
  saving.value = true
  try {
    const result = await ApiRepository.criar({ nome: nome.value.trim(), permissoes: selectedScopes.value, inicioEm, expiraEm })
    createOpen.value = false
    secret.value = result.token
    copied.value = false
    page.value = 1
    refresh()
  } catch (error) { formError.value = message(error) }
  finally { saving.value = false }
}
async function changeToken(token: ApiToken, action: 'revoke' | 'remove') {
  if (support || mutating.value) return
  mutating.value = token.id
  try {
    const remove = action === 'remove'
    if (!(await confirm({
      variant: remove ? 'alert-dialog' : 'dialog',
      title: remove ? 'Excluir token?' : 'Revogar token?',
      message: remove
        ? `O token “${token.nome}” será excluído da lista e perderá o acesso à API. Essa ação é definitiva. Os registros criados pela integração serão mantidos.`
        : `A integração “${token.nome}” perderá o acesso nas próximas requisições. Essa ação é definitiva.`,
      confirmText: remove ? 'Excluir token' : 'Revogar token',
      colorButton: 'danger',
    }))) return
    if (remove) await ApiRepository.excluir(token.id)
    else await ApiRepository.revogar(token.id)
    toast.success(remove ? 'Token excluído.' : 'Token revogado.')
    if (remove && rows.value.length === 1 && page.value > 1) page.value--
    refresh()
  } catch (error) { toast.error(message(error)) }
  finally { mutating.value = null }
}
async function copySecret() {
  try { await navigator.clipboard.writeText(secret.value); copied.value = true; toast.success('Token copiado.') }
  catch { toast.error('Não foi possível copiar. Selecione e copie o token manualmente.') }
}
async function changePage(offset: number) { page.value += offset; await load() }
const columns: ColumnDef<ApiToken>[] = [
  { accessorKey: 'nome', header: 'Token', enableSorting: false, cell: ({ row }) => h('div', { class: 'min-w-32 max-w-64 space-y-1' }, [h('p', { class: 'truncate font-medium', title: row.original.nome }, row.original.nome), h('code', { class: 'text-xs text-muted-foreground' }, `${row.original.prefixo}…`)]) },
  { id: 'status', header: 'Status', enableSorting: false, cell: ({ row }) => h(Badge, { variant: tokenStatus(row.original) === 'Ativo' ? 'default' : 'secondary' }, () => tokenStatus(row.original)) },
  { accessorKey: 'permissoes', header: 'Permissões', enableSorting: false, cell: ({ row }) => h(TokenPermissions, { permissions: row.original.permissoes, labels: scopes.value, tokenName: row.original.nome }) },
  { accessorKey: 'expiraEm', header: 'Validade (Brasília)', enableSorting: false, cell: ({ row }) => h('div', { class: 'whitespace-nowrap text-xs space-y-1' }, [h('p', `De ${tokenDate(row.original.inicioEm)}`), h('p', `Até ${tokenDate(row.original.expiraEm)}`)]) },
  { accessorKey: 'ultimoUsoEm', header: 'Último uso', enableSorting: false, cell: ({ row }) => tokenDate(row.original.ultimoUsoEm) },
  { id: 'acoes', header: 'Ações', enableSorting: false, enableHiding: false, cell: ({ row }) => h(TokenActions, { token: row.original, disabled: support || !!mutating.value, busy: mutating.value === row.original.id, onRevoke: () => changeToken(row.original, 'revoke'), onRemove: () => changeToken(row.original, 'remove') }) },
]
onMounted(load)
</script>

<template>
  <section class="space-y-4">
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
      <div><h1 class="flex items-center gap-2 text-2xl font-bold text-foreground"><KeyRound class="h-6 w-6 text-primary" :stroke-width="2.5" aria-hidden="true" />API</h1><p class="text-sm text-muted-foreground">Tokens de acesso para conectar seus sistemas ao Gestão Fácil.</p></div>
      <div class="flex flex-wrap gap-2"><Button variant="outline" as-child><a :href="apiDocumentationUrl" target="_blank" rel="noopener noreferrer"><BookOpen class="mr-2 size-4" aria-hidden="true" />Documentação</a></Button><Button :disabled="support || !!loadError || loading" @click="openCreate"><Plus class="mr-2 size-4" aria-hidden="true" />Criar token</Button></div>
    </div>
    <div v-if="support" class="rounded-lg border p-4 text-sm" role="status">A criação, a revogação e a exclusão de tokens estão disponíveis ao administrador fora da sessão de suporte.</div>
    <Card class="overflow-hidden"><CardContent class="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div class="space-y-2"><h2 class="flex items-center gap-2 text-base font-semibold"><ShieldCheck class="size-4 text-primary" aria-hidden="true" />Uma credencial para cada integração</h2><p class="text-sm leading-relaxed text-muted-foreground">Defina a validade, selecione as permissões e revogue o acesso quando precisar. O segredo fica visível apenas uma vez, ao criar o token.</p></div>
      <div class="min-w-0 space-y-3 rounded-lg border bg-muted/40 p-4"><p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">URL base · versão 1</p><code class="block break-all text-sm">{{ apiIntegrationUrl }}</code><p class="text-xs leading-relaxed text-muted-foreground">Envie o token em <code>Authorization: Bearer</code>. Consulte exemplos e teste as chamadas na documentação Scalar.</p><a :href="apiDocumentationUrl" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"><BookOpen class="size-4" aria-hidden="true" />Explorar a API</a></div>
    </CardContent></Card>
    <div class="flex items-center justify-between gap-3"><div><h2 class="text-lg font-semibold">Tokens de acesso</h2><p class="text-sm text-muted-foreground">Gerencie as credenciais da sua conta.</p></div><Button variant="outline" size="sm" :disabled="loading" @click="refresh"><RefreshCw class="mr-2 size-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />Atualizar</Button></div>
    <div class="hidden md:block"><DataTable :key="refreshKey" :columns="columns" api="/integracao/tokens" search-placeholder="Buscar token pelo nome" empty-title="Nenhum token encontrado" empty-description="Crie um token para conectar sua primeira integração." /></div>
    <div class="space-y-3 md:hidden">
      <form class="flex gap-2" @submit.prevent="page = 1; load()"><Label for="api-token-search" class="sr-only">Buscar tokens</Label><Input id="api-token-search" v-model="search" placeholder="Buscar token pelo nome" /><Button type="submit" variant="outline" :disabled="loading">Buscar</Button></form>
      <div v-if="loadError" class="rounded-lg border border-destructive/30 p-4 text-sm text-destructive" role="alert">{{ loadError }}<Button variant="outline" size="sm" class="mt-2" @click="load">Tentar novamente</Button></div>
      <p v-else-if="loading" class="py-10 text-center text-sm text-muted-foreground" role="status">Carregando tokens…</p>
      <Card v-for="token in rows" v-else :key="token.id"><CardContent class="space-y-4 p-4"><div class="flex items-start justify-between gap-2"><div class="min-w-0"><p class="break-words font-medium">{{ token.nome }}</p><code class="text-xs text-muted-foreground">{{ token.prefixo }}…</code></div><div class="flex shrink-0 items-center gap-2"><Badge :variant="tokenStatus(token) === 'Ativo' ? 'default' : 'secondary'">{{ tokenStatus(token) }}</Badge><TokenActions :token="token" :disabled="support || !!mutating" :busy="mutating === token.id" @revoke="changeToken(token, 'revoke')" @remove="changeToken(token, 'remove')" /></div></div><TokenPermissions :permissions="token.permissoes" :labels="scopes" :token-name="token.nome" /><dl class="space-y-1 text-xs text-muted-foreground"><div>Início: {{ tokenDate(token.inicioEm) }}</div><div>Validade: {{ tokenDate(token.expiraEm) }} (Brasília)</div><div>Último uso: {{ tokenDate(token.ultimoUsoEm) }}</div></dl></CardContent></Card>
      <Card v-if="!loading && !loadError && !rows.length"><CardContent class="space-y-2 p-8 text-center"><KeyRound class="mx-auto size-8 text-muted-foreground" aria-hidden="true" /><p class="font-medium">Nenhum token encontrado</p><p class="text-sm text-muted-foreground">Crie um token para conectar sua primeira integração.</p></CardContent></Card>
      <div v-if="total > 10" class="flex items-center justify-between gap-2"><Button variant="outline" :disabled="loading || page <= 1" @click="changePage(-1)">Anterior</Button><span class="text-xs">{{ page }} de {{ totalPages }}</span><Button variant="outline" :disabled="loading || page >= totalPages" @click="changePage(1)">Próxima</Button></div>
    </div>

    <Dialog :open="createOpen" @update:open="value => { if (!saving) createOpen = value }"><DialogContent class="max-h-[90dvh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>Criar token de API</DialogTitle><DialogDescription>Escolha o período de acesso e as permissões desta integração.</DialogDescription></DialogHeader>
      <form class="space-y-5" @submit.prevent="create">
        <div class="space-y-2"><Label for="api-token-name">Nome da integração</Label><Input id="api-token-name" v-model="nome" required minlength="2" maxlength="100" placeholder="Ex.: Loja online" :disabled="saving" /></div>
        <div class="grid gap-4 sm:grid-cols-2"><div class="space-y-2"><Label for="dp-input-api-token-start">Início do acesso</Label><Calendarpicker uid="api-token-start" :aria-labels="{ input: 'Início do acesso' }" v-model="inicio" :required="false" placeholder="Imediatamente" /><p class="text-xs text-muted-foreground">Em branco, o acesso começa agora.</p></div><div class="space-y-2"><Label for="dp-input-api-token-end">Válido até</Label><Calendarpicker uid="api-token-end" :aria-labels="{ input: 'Válido até' }" v-model="expira" :required="true" :min-date="new Date()" /><p class="text-xs text-muted-foreground">Até 23h59 do dia escolhido, em Brasília.</p></div></div>
        <fieldset class="space-y-3" :disabled="saving"><legend class="text-sm font-medium">Permissões</legend><p class="text-xs text-muted-foreground">Marque somente o que a integração precisa. Nenhuma permissão vem selecionada.</p><div v-for="group in groups" :key="group.nome" class="rounded-lg border p-3"><p class="mb-2 text-sm font-medium">{{ group.nome }}</p><label v-for="scope in group.scopes" :key="scope.codigo" class="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-muted"><input type="checkbox" :checked="selectedScopes.includes(scope.codigo)" class="size-4 accent-primary" @change="toggleScope(scope.codigo)" /><span class="text-sm">{{ scope.nome }}</span></label></div></fieldset>
        <p v-if="formError" class="text-sm text-destructive" role="alert">{{ formError }}</p>
        <DialogFooter><Button type="button" variant="outline" :disabled="saving" @click="createOpen = false">Cancelar</Button><Button type="submit" :disabled="saving"><LoaderCircle v-if="saving" class="mr-2 size-4 animate-spin" aria-hidden="true" />{{ saving ? 'Criando…' : 'Criar token' }}</Button></DialogFooter>
      </form>
    </DialogContent></Dialog>
    <Dialog :open="!!secret" @update:open="value => { if (!value) secret = '' }"><DialogContent class="sm:max-w-xl"><DialogHeader><DialogTitle>Guarde seu token</DialogTitle><DialogDescription>Este é o único momento em que o token completo será exibido. Copie e salve em um local seguro antes de fechar.</DialogDescription></DialogHeader><div class="space-y-4"><code class="block select-all break-all rounded-lg border bg-muted p-4 text-sm">{{ secret }}</code><Button variant="outline" class="w-full" @click="copySecret"><Check v-if="copied" class="mr-2 size-4" aria-hidden="true" /><Copy v-else class="mr-2 size-4" aria-hidden="true" />{{ copied ? 'Copiado' : 'Copiar token' }}</Button><p class="text-xs text-muted-foreground">Se perder este token, revogue-o e crie outro. Nunca o coloque em código público ou no frontend de uma integração.</p></div><DialogFooter><Button @click="secret = ''">Já salvei o token</Button></DialogFooter></DialogContent></Dialog>
  </section>
</template>
