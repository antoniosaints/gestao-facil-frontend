<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Copy, Info, LoaderCircle, LockKeyhole, Plus, Save, ShieldCheck, Sparkles, Trash2, Users } from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import ModalView from '@/components/formulario/ModalView.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { AppTooltip } from '@/components/ui/tooltip'
import PermissoesPerfilEditor from './PermissoesPerfilEditor.vue'
import permissionDependencies from '@/permissions/dependencies.json'
import { useConfirm } from '@/composables/useConfirm'
import { PerfisRepository, type PerfilAcesso, type PerfisResponse, type ModuloPermissoes } from '@/repositories/perfis-repository'

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ changed: [] }>()
const toast = useToast()
const data = ref<PerfisResponse>({ perfis: [], modulos: [], podeGerenciar: false, podeGerarComIa: false })
const aiOpen = ref(false)
const aiPrompt = ref('')
const aiGenerating = ref(false)
const aiError = ref('')
const aiObservations = ref<string[]>([])
const aiSuggested = ref(false)
const canGenerate = computed(() => data.value.podeGerenciar && data.value.podeGerarComIa)
let aiRequest: AbortController | undefined
let generationVersion = 0
function resetAi() {
  generationVersion++
  aiRequest?.abort(); aiRequest = undefined
  aiGenerating.value = false; aiOpen.value = false; aiError.value = ''
}
onBeforeUnmount(resetAi)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const selected = ref<PerfilAcesso | null>(null)
const editing = ref(false)
const name = ref('')
const description = ref('')
const active = ref(true)
const checked = ref<string[]>([])
const readOnly = computed(() => !data.value.podeGerenciar || Boolean(selected.value?.codigoPadrao))
const editableKeys = computed(() => new Set(data.value.modulos.flatMap(module => module.permissoes.filter(permission => !permission.somenteRoot).map(permission => permission.chave))))

const selectedPermissionCount = computed(() => data.value.modulos.reduce((count, module) => count + module.permissoes.filter(permission => checked.value.includes(permission.chave)).length, 0))
const editorTitle = computed(() => readOnly.value ? 'Permissões do perfil' : selected.value ? 'Editar perfil' : 'Novo perfil')

async function load() {
  loading.value = true; error.value = ''
  try { data.value = await PerfisRepository.listar() }
  catch (cause: any) { error.value = cause.response?.data?.message || 'Não foi possível carregar os perfis. Tente novamente.' }
  finally { loading.value = false }
}
watch(open, value => { resetAi(); aiSuggested.value = false; aiObservations.value = []; if (value) { editing.value = false; aiPrompt.value = ''; void load() } })
function show(profile?: PerfilAcesso, duplicate = false) {
  resetAi(); aiSuggested.value = false; aiObservations.value = []
  selected.value = duplicate ? null : profile || null
  name.value = duplicate ? `${profile!.nome} personalizado` : profile?.nome || ''
  description.value = profile?.descricao || ''
  active.value = profile?.ativo ?? true
  checked.value = (profile?.permissoes || []).filter(key => !duplicate || editableKeys.value.has(key))
  editing.value = true
}
function togglePermission(key: string, enabled: boolean) {
  if (readOnly.value) return
  const keys = new Set(checked.value)
  if (enabled) {
    keys.add(key)
    const module = key.split(':')[0]
    if (!key.endsWith(':consultar_opcoes') && editableKeys.value.has(`${module}:visualizar`)) keys.add(`${module}:visualizar`)
    const dependencies: Record<string,string[]> = permissionDependencies
    for (const dependency of dependencies[key] ?? []) if (editableKeys.value.has(dependency)) keys.add(dependency)
  } else keys.delete(key)
  checked.value = [...keys]
}
function toggleModule(module: ModuloPermissoes) {
  const keys = module.permissoes.filter(permission => !permission.somenteRoot).map(permission => permission.chave)
  const all = keys.every(key => checked.value.includes(key))
  for (const key of keys) togglePermission(key, !all)
}
async function generateWithAi() {
  if (!canGenerate.value || aiGenerating.value || aiPrompt.value.trim().length < 10) return
  const version = ++generationVersion
  aiRequest = new AbortController()
  aiGenerating.value = true; aiError.value = ''
  try {
    const draft = await PerfisRepository.gerarComIa(aiPrompt.value.trim(), aiRequest.signal)
    if (version !== generationVersion || !open.value) return
    data.value.modulos = draft.modulos
    selected.value = null; name.value = draft.nome; description.value = draft.descricao
    active.value = true; checked.value = draft.permissoes.filter(key => editableKeys.value.has(key))
    aiObservations.value = draft.observacoes; aiSuggested.value = true
    aiOpen.value = false; editing.value = true
  } catch (cause: any) {
    if (version === generationVersion && cause?.code !== 'ERR_CANCELED') {
      aiError.value = cause.response?.data?.message || 'Não foi possível gerar a sugestão. Tente novamente.'
      if (cause.response?.status === 403) void load()
    }
  } finally { if (version === generationVersion) { aiGenerating.value = false; aiRequest = undefined } }
}
async function save() {
  if (readOnly.value || saving.value || !name.value.trim()) return
  saving.value = true
  try {
    await PerfisRepository.salvar({ nome: name.value.trim(), descricao: description.value.trim(), ativo: active.value,
      permissoes: checked.value.filter(key => editableKeys.value.has(key)), ...(selected.value ? { versao: selected.value.versao } : {}),
    }, selected.value?.id)
    toast.success('Perfil salvo com sucesso.'); editing.value = false; emit('changed'); await load()
  } catch (cause: any) { toast.error(cause.response?.data?.message || 'Não foi possível salvar o perfil.') }
  finally { saving.value = false }
}
async function remove(profile: PerfilAcesso) {
  if (!data.value.podeGerenciar || profile.codigoPadrao || saving.value) return
  if (!await useConfirm().confirm({ variant: 'alert-dialog', title: 'Excluir perfil', message: `Excluir o perfil “${profile.nome}”? Usuários vinculados precisam receber outro perfil antes da exclusão.`, confirmText: 'Excluir perfil' })) return
  saving.value = true
  try { await PerfisRepository.excluir(profile.id); toast.success('Perfil excluído.'); emit('changed'); await load() }
  catch (cause: any) { toast.error(cause.response?.data?.message || 'Não foi possível excluir o perfil.') }
  finally { saving.value = false }
}
</script>

<template>
  <ModalView
    v-model:open="open"
    :title="editing ? editorTitle : 'Perfis de acesso'"
    :description="editing ? (readOnly ? 'Consulte os dados do perfil e seus acessos por módulo.' : 'Configure os dados do perfil e escolha os acessos por módulo.') : 'Defina o que cada usuário pode visualizar e realizar nos módulos da sua conta.'"
    :size="editing ? '5xl' : '4xl'"
    :body-key="editing ? 'editor' : 'list'"
    body-class="min-h-0 overflow-y-auto px-4 py-4 sm:px-6"
  >
    <div class="space-y-4">
      <div v-if="loading" role="status" class="py-12 text-center text-sm text-muted-foreground">Carregando perfis de acesso…</div>
      <div v-else-if="error" role="alert" class="space-y-3 rounded-lg border border-destructive/30 p-4"><p>{{ error }}</p><Button variant="outline" @click="load">Tentar novamente</Button></div>
      <template v-else-if="!editing">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="max-w-xl text-sm text-muted-foreground">Os perfis padrão preservam os acessos existentes. Use um deles como base para criar um perfil personalizado.</p>
          <div class="flex flex-wrap gap-2">
            <Button v-if="canGenerate" variant="outline" :disabled="aiGenerating" @click="aiOpen = !aiOpen; aiError = ''"><Sparkles class="size-4" />Gerar perfil com IA</Button>
            <Button v-if="data.podeGerenciar" :disabled="aiGenerating" @click="show()"><Plus class="size-4" />Novo perfil</Button>
          </div>
        </div>
        <p v-if="!data.podeGerenciar" class="flex items-center gap-2 text-sm text-muted-foreground"><LockKeyhole class="size-4" />Somente o usuário root pode criar e alterar perfis.</p>
        <section v-if="aiOpen && canGenerate" class="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-4" aria-labelledby="profile-ai-heading" :aria-busy="aiGenerating">
          <div class="flex items-center gap-2"><Sparkles class="size-4 text-primary" /><h3 id="profile-ai-heading" class="text-sm font-semibold">Descreva a função e deixe a IA selecionar os acessos</h3></div>
          <div class="space-y-2"><Label for="profile-ai-request">O que este usuário precisa fazer?</Label><Textarea id="profile-ai-request" v-model="aiPrompt" rows="4" maxlength="2000" :disabled="aiGenerating" placeholder="Ex.: Preciso de um vendedor que cadastre clientes, crie e fature vendas, mas não possa excluir vendas, estornar pagamentos ou acessar o financeiro." /></div>
          <p class="text-xs text-muted-foreground">A sugestão usa apenas os módulos instalados e utiliza a franquia do CORE IA. Você poderá revisar os acessos antes de salvar.</p>
          <p v-if="aiError" role="alert" class="text-sm text-destructive">{{ aiError }}</p>
          <p v-if="aiGenerating" role="status" aria-live="polite" class="text-sm text-muted-foreground">Analisando a função e selecionando as permissões…</p>
          <div class="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" :disabled="aiGenerating" @click="resetAi">Cancelar</Button><Button type="button" :disabled="aiGenerating || aiPrompt.trim().length < 10" @click="generateWithAi"><LoaderCircle v-if="aiGenerating" class="size-4 animate-spin" /><Sparkles v-else class="size-4" />{{ aiGenerating ? 'Gerando sugestão…' : 'Gerar sugestão' }}</Button></div>
        </section>
        <div class="divide-y rounded-lg border">
          <article v-for="profile in data.perfis" :key="profile.id" class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <ShieldCheck class="size-4 text-primary" />
                <AppTooltip v-if="profile.descricao?.trim()" :text="profile.descricao">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-sm text-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    :aria-label="`Descrição do perfil ${profile.nome}`"
                  >
                    <strong>{{ profile.nome }}</strong>
                    <Info class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                </AppTooltip>
                <strong v-else class="text-sm">{{ profile.nome }}</strong>
                <Badge variant="outline">{{ profile.codigoPadrao ? 'Padrão' : 'Personalizado' }}</Badge>
                <Badge v-if="!profile.ativo" variant="secondary">Inativo</Badge>
              </div>
              <p class="flex items-center gap-1 text-xs text-muted-foreground"><Users class="size-3" />{{ profile.quantidadeUsuarios }} usuário(s) · {{ profile.permissoes.length }} permissões disponíveis</p>
            </div>
            <div class="flex shrink-0 flex-wrap gap-2">
              <Button variant="outline" size="sm" :disabled="aiGenerating" @click="show(profile)">{{ data.podeGerenciar && !profile.codigoPadrao ? 'Editar' : 'Ver permissões' }}</Button>
              <Button v-if="data.podeGerenciar" variant="outline" size="sm" :disabled="aiGenerating" @click="show(profile, true)"><Copy class="size-3.5" />Usar como base</Button>
              <Button v-if="data.podeGerenciar && !profile.codigoPadrao" variant="outline" size="sm" class="text-destructive" :disabled="saving || aiGenerating" @click="remove(profile)"><Trash2 class="size-3.5" /><span class="sr-only">Excluir {{ profile.nome }}</span></Button>
            </div>
          </article>
        </div>
      </template>
      <form v-else id="access-profile-form" class="space-y-5" @submit.prevent="save">
        <section v-if="aiSuggested" class="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3" aria-label="Sugestão da IA">
          <p class="flex items-center gap-2 text-sm font-medium"><Sparkles class="size-4 text-primary" aria-hidden="true" />Perfil sugerido pela IA</p>
          <p class="text-xs text-muted-foreground">Revise as permissões selecionadas antes de salvar o perfil.</p>
          <details v-if="aiObservations.length" class="text-xs text-muted-foreground">
            <summary class="cursor-pointer font-medium">Recomendações da IA</summary>
            <ul class="mt-2 list-disc space-y-1 pl-5"><li v-for="(observation, index) in aiObservations" :key="index">{{ observation }}</li></ul>
          </details>
        </section>
        <div v-if="selected?.codigoPadrao" class="flex flex-col gap-3 rounded-lg bg-muted/50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <p class="flex items-start gap-2 text-xs leading-5 text-muted-foreground"><LockKeyhole class="mt-0.5 size-4 shrink-0" aria-hidden="true" />Este perfil padrão é protegido. Crie uma cópia para personalizar os acessos.</p>
          <Button v-if="data.podeGerenciar" type="button" variant="outline" size="sm" class="shrink-0" @click="show(selected, true)"><Copy class="size-3.5" aria-hidden="true" />Usar como base</Button>
        </div>
        <section class="space-y-4" aria-labelledby="profile-details-heading">
          <h3 id="profile-details-heading" class="text-base font-semibold">Dados do perfil</h3>
          <div class="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div class="space-y-1.5"><Label for="access-profile-name">Nome do perfil</Label><Input id="access-profile-name" v-model="name" required maxlength="100" :disabled="readOnly || saving" placeholder="Ex.: Operador financeiro" /></div>
            <div class="flex min-h-9 items-center justify-between gap-4 rounded-md border px-3 py-1.5 sm:min-w-40">
              <Label for="access-profile-active" class="text-sm">Perfil ativo</Label>
              <Switch id="access-profile-active" v-model="active" :disabled="readOnly || saving" />
            </div>
          </div>
          <div class="space-y-1.5"><Label for="access-profile-description">Descrição <span class="font-normal text-muted-foreground">(opcional)</span></Label><Textarea id="access-profile-description" v-model="description" rows="2" maxlength="500" :disabled="readOnly || saving" class="min-h-16 resize-y" placeholder="Descreva as responsabilidades deste perfil" /></div>
        </section>
        <div class="border-t pt-4">
          <PermissoesPerfilEditor :modules="data.modulos" :checked="checked" :read-only="readOnly" :disabled="saving" @toggle-permission="togglePermission" @toggle-module="toggleModule" />
        </div>
      </form>
    </div>
    <template v-if="editing && !loading && !error" #footer>
      <div class="flex items-center justify-between gap-3">
        <p class="text-xs text-muted-foreground"><span class="font-semibold text-foreground">{{ selectedPermissionCount }}</span> permissões selecionadas</p>
        <div class="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" :disabled="saving" @click="editing = false">{{ readOnly ? 'Voltar' : 'Cancelar' }}</Button>
          <Button v-if="!readOnly" type="submit" form="access-profile-form" :disabled="saving || !name.trim()"><LoaderCircle v-if="saving" class="size-4 animate-spin" aria-hidden="true" /><Save v-else class="size-4" aria-hidden="true" />{{ saving ? 'Salvando…' : 'Salvar perfil' }}</Button>
        </div>
      </div>
    </template>
  </ModalView>
</template>
