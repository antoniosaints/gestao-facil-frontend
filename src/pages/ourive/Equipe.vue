<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue'
import {
  BadgeCheck,
  Check,
  Gem,
  Hammer,
  Headset,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UsersRound,
} from 'lucide-vue-next'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/tabela/DataTable.vue'
import BadgeCell from '@/components/tabela/BadgeCell.vue'
import ListingRowActions from '@/components/tabela/ListingRowActions.vue'
import { standardColumns } from '@/components/tabela/standardColumns'
import CompactMetricCard from '@/components/dashboard/CompactMetricCard.vue'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AppTooltip } from '@/components/ui/tooltip'
import ModalView from '@/components/formulario/ModalView.vue'
import { OuriveRepository } from '@/repositories/ourive-repository'
import { includesSearchText } from '@/utils/searchText'

interface TeamMember {
  id: number
  nome: string
  email: string
  status: string | boolean
  papeis: string[]
  especialidadeIds: number[]
}
interface Specialty {
  id: number
  nome: string
  descricao?: string | null
  ativo?: boolean
}
const toast = useToast()
const loading = ref(false),
  error = ref(''),
  savingId = ref<number | null>(null),
  savingSpecialty = ref(false)
const team = ref<TeamMember[]>([]),
  specialties = ref<Specialty[]>([])
const activeTab = ref('equipe'),
  editOpen = ref(false),
  specialtyOpen = ref(false)
const selected = ref<TeamMember | null>(null),
  specialtySearch = ref('')
const specialtyForm = reactive({
  id: undefined as number | undefined,
  nome: '',
  descricao: '',
  ativo: true,
})
const roleOptions = [
  {
    value: 'GESTOR',
    label: 'Gestor',
    icon: ShieldCheck,
    description: 'Gerencia a operação e as configurações do ateliê.',
  },
  {
    value: 'ATENDIMENTO',
    label: 'Atendimento',
    icon: Headset,
    description: 'Recebe peças e prepara os orçamentos.',
  },
  {
    value: 'OURIVE',
    label: 'Ourive',
    icon: Hammer,
    description: 'Executa e acompanha as etapas de produção.',
  },
  {
    value: 'REVISAO',
    label: 'Revisão',
    icon: BadgeCheck,
    description: 'Confere os serviços e realiza as entregas.',
  },
]
const roleLabel = (role: string) => roleOptions.find((item) => item.value === role)?.label || role
const memberStatus = (row: TeamMember) =>
  row.status === false || row.status === 'INATIVO' ? 'INATIVO' : 'ATIVO'
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toLocaleUpperCase('pt-BR')
const memberSpecialties = (member: TeamMember) =>
  specialties.value.filter((item) => member.especialidadeIds?.includes(item.id))
const specialtyMembers = (specialty: Specialty) =>
  team.value.filter((member) => member.especialidadeIds?.includes(specialty.id))
const activeMembers = computed(
  () => team.value.filter((member) => memberStatus(member) === 'ATIVO').length,
)
const goldsmiths = computed(
  () => team.value.filter((member) => member.papeis?.includes('OURIVE')).length,
)
const activeSpecialties = computed(
  () => specialties.value.filter((item) => item.ativo !== false).length,
)
const filters = reactive({ papel: '', status: '', especialidade: '' })
const catalogFilters = reactive({ status: '', vinculo: '' })
const roleFilter = computed({
  get: () => filters.papel || 'TODOS',
  set: (value: string) => {
    filters.papel = value === 'TODOS' ? '' : value
  },
})
const statusFilter = computed({
  get: () => filters.status || 'TODOS',
  set: (value: string) => {
    filters.status = value === 'TODOS' ? '' : value
  },
})
const specialtyFilter = computed({
  get: () => filters.especialidade || 'TODAS',
  set: (value: string) => {
    filters.especialidade = value === 'TODAS' ? '' : value
  },
})
const catalogStatus = computed({
  get: () => catalogFilters.status || 'TODOS',
  set: (value: string) => {
    catalogFilters.status = value === 'TODOS' ? '' : value
  },
})
const catalogLink = computed({
  get: () => catalogFilters.vinculo || 'TODOS',
  set: (value: string) => {
    catalogFilters.vinculo = value === 'TODOS' ? '' : value
  },
})
const visibleTeam = computed(() =>
  team.value.filter(
    (member) =>
      (!filters.papel ||
        (filters.papel === 'SEM_FUNCAO'
          ? !member.papeis?.length
          : member.papeis?.includes(filters.papel))) &&
      (!filters.status || memberStatus(member) === filters.status) &&
      (!filters.especialidade ||
        (filters.especialidade === 'SEM_ESPECIALIDADE'
          ? !member.especialidadeIds?.length
          : member.especialidadeIds?.includes(Number(filters.especialidade)))),
  ),
)
const catalog = computed(() =>
  specialties.value.filter(
    (item) =>
      (!catalogFilters.status || (catalogFilters.status === 'ATIVA') === (item.ativo !== false)) &&
      (!catalogFilters.vinculo ||
        (catalogFilters.vinculo === 'COM_EQUIPE') === specialtyMembers(item).length > 0),
  ),
)
const filteredSpecialties = computed(() =>
  specialties.value.filter((item) =>
    includesSearchText(`${item.nome} ${item.descricao || ''}`, specialtySearch.value),
  ),
)
const searchMember = (member: TeamMember) =>
  [
    member.nome,
    member.email,
    ...member.papeis.map(roleLabel),
    ...memberSpecialties(member).map((item) => item.nome),
  ].join(' ')
const searchSpecialty = (item: Specialty) =>
  [item.nome, item.descricao, ...specialtyMembers(item).map((member) => member.nome)].join(' ')

function editMember(member: TeamMember) {
  selected.value = {
    ...member,
    papeis: [...(member.papeis || [])],
    especialidadeIds: [...(member.especialidadeIds || [])],
  }
  specialtySearch.value = ''
  editOpen.value = true
}
function setRole(role: string, checked: boolean | 'indeterminate') {
  if (!selected.value || savingId.value != null) return
  selected.value.papeis = selected.value.papeis.filter((item) => item !== role)
  if (checked === true) selected.value.papeis.push(role)
}
function setSpecialty(id: number, checked: boolean | 'indeterminate') {
  if (!selected.value || savingId.value != null) return
  selected.value.especialidadeIds = selected.value.especialidadeIds.filter((item) => item !== id)
  if (checked === true) selected.value.especialidadeIds.push(id)
}
function openSpecialty(item?: Specialty) {
  Object.assign(specialtyForm, {
    id: item?.id,
    nome: item?.nome || '',
    descricao: item?.descricao || '',
    ativo: item?.ativo !== false,
  })
  specialtyOpen.value = true
}
async function load() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    ;[team.value, specialties.value] = await Promise.all([
      OuriveRepository.equipe(),
      OuriveRepository.especialidades(),
    ])
  } catch {
    error.value = 'Não foi possível carregar a equipe e as especialidades.'
    toast.error(error.value)
  } finally {
    loading.value = false
  }
}
async function saveSpecialty() {
  if (specialtyForm.nome.trim().length < 2 || savingSpecialty.value) return
  savingSpecialty.value = true
  try {
    await OuriveRepository.salvarEspecialidade({
      ...specialtyForm,
      nome: specialtyForm.nome.trim(),
      descricao: specialtyForm.descricao.trim(),
    })
    specialtyOpen.value = false
    toast.success(specialtyForm.id ? 'Especialidade atualizada.' : 'Especialidade adicionada.')
    await load()
  } catch (cause: any) {
    toast.error(cause.response?.data?.error?.message || 'Não foi possível salvar a especialidade.')
  } finally {
    savingSpecialty.value = false
  }
}
async function saveMember() {
  if (!selected.value || savingId.value != null) return
  const member = selected.value
  savingId.value = member.id
  try {
    await OuriveRepository.salvarEquipe(member.id, {
      papeis: member.papeis,
      especialidadeIds: member.especialidadeIds,
    })
    editOpen.value = false
    toast.success(`${member.nome} atualizado.`)
    await load()
  } catch (cause: any) {
    toast.error(
      cause.response?.data?.error?.message || 'Não foi possível atualizar o profissional.',
    )
  } finally {
    savingId.value = null
  }
}
const columns = standardColumns<TeamMember>([
  {
    accessorKey: 'nome',
    header: 'Profissional',
    enableHiding: false,
    cell: ({ row }) =>
      h('div', { class: 'flex items-center gap-3 py-1' }, [
        h(
          'span',
          {
            class:
              'grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary',
            'aria-hidden': 'true',
          },
          initials(row.original.nome),
        ),
        h('div', { class: 'min-w-0' }, [
          h('p', { class: 'max-w-56 truncate font-medium' }, row.original.nome),
          h('p', { class: 'max-w-56 truncate text-xs text-muted-foreground' }, row.original.email),
        ]),
      ]),
  },
  {
    id: 'funcoes',
    accessorFn: (row) => row.papeis.map(roleLabel).join(', '),
    header: 'Funções',
    cell: ({ row }) =>
      row.original.papeis.length
        ? h(
            'div',
            { class: 'flex max-w-64 flex-wrap gap-1' },
            row.original.papeis.map((role) =>
              h(Badge, { variant: 'secondary', class: 'gap-1 font-normal' }, () => [
                h(roleOptions.find((item) => item.value === role)?.icon || UsersRound, {
                  class: 'size-3',
                  'aria-hidden': true,
                }),
                roleLabel(role),
              ]),
            ),
          )
        : h('span', { class: 'text-xs text-muted-foreground' }, 'Sem função atribuída'),
  },
  {
    id: 'especialidades',
    accessorFn: (row) =>
      memberSpecialties(row)
        .map((item) => item.nome)
        .join(', '),
    header: 'Especialidades',
    cell: ({ row }) => {
      const items = memberSpecialties(row.original)
      return items.length
        ? h('div', { class: 'flex max-w-64 flex-wrap items-center gap-1' }, [
            ...items
              .slice(0, 2)
              .map((item) =>
                h(Badge, { variant: 'outline', class: 'max-w-40 font-normal' }, () =>
                  h('span', { class: 'truncate' }, item.nome),
                ),
              ),
            ...(items.length > 2
              ? [
                  h(
                    AppTooltip,
                    {
                      text: items
                        .slice(2)
                        .map((item) => item.nome)
                        .join('\n'),
                    },
                    () =>
                      h(
                        'button',
                        {
                          type: 'button',
                          class:
                            'rounded px-1.5 py-0.5 text-xs text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          'aria-label': `Ver mais ${items.length - 2} especialidades de ${row.original.nome}`,
                        },
                        `+${items.length - 2}`,
                      ),
                  ),
                ]
              : []),
          ])
        : h('span', { class: 'text-xs text-muted-foreground' }, 'Nenhuma vinculada')
    },
  },
  {
    id: 'status',
    accessorFn: memberStatus,
    header: 'Status',
    cell: ({ row }) =>
      h(BadgeCell, {
        label: memberStatus(row.original) === 'ATIVO' ? 'Ativo' : 'Inativo',
        color: memberStatus(row.original) === 'ATIVO' ? 'green' : 'gray',
        size: 'sm',
        capitalize: false,
      }),
  },
  {
    id: 'acoes',
    header: 'Ações',
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) =>
      h(ListingRowActions, {
        label: `Ações de ${row.original.nome}`,
        items: [
          {
            label: 'Editar funções e especialidades',
            icon: Pencil,
            run: () => editMember(row.original),
          },
        ],
      }),
  },
])
const specialtyColumns = standardColumns<Specialty>([
  {
    accessorKey: 'nome',
    header: 'Especialidade',
    enableHiding: false,
    cell: ({ row }) =>
      h('div', { class: 'flex items-center gap-2 py-1' }, [
        h(Gem, { class: 'size-4 shrink-0 text-primary', 'aria-hidden': true }),
        h('p', { class: 'max-w-64 truncate font-medium' }, row.original.nome),
        ...(row.original.descricao
          ? [
              h(AppTooltip, { text: row.original.descricao }, () =>
                h(
                  'button',
                  {
                    type: 'button',
                    class:
                      'shrink-0 rounded text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    'aria-label': `Descrição de ${row.original.nome}`,
                  },
                  [h(Info, { class: 'size-3.5', 'aria-hidden': true })],
                ),
              ),
            ]
          : []),
      ]),
  },
  {
    id: 'profissionais',
    accessorFn: (row) => specialtyMembers(row).length,
    header: 'Profissionais vinculados',
    cell: ({ row }) => {
      const members = specialtyMembers(row.original)
      return members.length
        ? h(AppTooltip, { text: members.map((member) => member.nome).join('\n') }, () =>
            h(
              'button',
              {
                type: 'button',
                class:
                  'inline-flex items-center gap-1.5 rounded text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                'aria-label': `Ver profissionais de ${row.original.nome}`,
              },
              [
                h(UsersRound, { class: 'size-3.5 text-muted-foreground', 'aria-hidden': true }),
                `${members.length} ${members.length === 1 ? 'profissional' : 'profissionais'}`,
              ],
            ),
          )
        : h('span', { class: 'text-xs text-muted-foreground' }, 'Nenhum profissional')
    },
  },
  {
    id: 'status',
    accessorFn: (row) => (row.ativo === false ? 'Inativa' : 'Ativa'),
    header: 'Status',
    cell: ({ row }) =>
      h(BadgeCell, {
        label: row.original.ativo === false ? 'Inativa' : 'Ativa',
        color: row.original.ativo === false ? 'gray' : 'green',
        size: 'sm',
        capitalize: false,
      }),
  },
  {
    id: 'acoes',
    header: 'Ações',
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) =>
      h(ListingRowActions, {
        label: `Ações da especialidade ${row.original.nome}`,
        items: [
          { label: 'Editar especialidade', icon: Pencil, run: () => openSpecialty(row.original) },
        ],
      }),
  },
])
onMounted(load)
</script>

<template>
  <section class="operations-workspace space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="flex items-center gap-2 text-2xl font-bold">
          <UsersRound class="size-6 text-primary" aria-hidden="true" />Equipe e especialidades
        </h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Organize as funções e as habilidades de quem trabalha no ateliê.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <Button :disabled="loading" @click="openSpecialty()"
          ><Plus class="size-4" aria-hidden="true" />Nova especialidade</Button
        ><AppTooltip text="Atualizar equipe e especialidades"
          ><Button
            variant="outline"
            size="icon"
            aria-label="Atualizar equipe e especialidades"
            :disabled="loading"
            @click="load"
            ><RefreshCw class="size-4" :class="{ 'motion-safe:animate-spin': loading }" /></Button
        ></AppTooltip>
      </div>
    </div>
    <div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <CompactMetricCard
        label="Profissionais"
        :value="String(team.length)"
        description="Usuários cadastrados na sua conta."
        :loading="loading"
      />
      <CompactMetricCard
        label="Em atividade"
        :value="String(activeMembers)"
        description="Profissionais com usuário ativo."
        :loading="loading"
      />
      <CompactMetricCard
        label="Ourives"
        :value="String(goldsmiths)"
        description="Profissionais com a função de ourive."
        :loading="loading"
      />
      <CompactMetricCard
        label="Especialidades ativas"
        :value="String(activeSpecialties)"
        description="Habilidades cadastradas para o ateliê."
        :loading="loading"
      />
    </div>
    <Tabs v-model="activeTab" class="space-y-4">
      <TabsList aria-label="Equipe e especialidades"
        ><TabsTrigger value="equipe" class="gap-2"
          ><UsersRound class="size-4" aria-hidden="true" />Equipe<Badge
            variant="secondary"
            class="px-1.5 text-xs"
            >{{ team.length }}</Badge
          ></TabsTrigger
        ><TabsTrigger value="especialidades" class="gap-2"
          ><Gem class="size-4" aria-hidden="true" />Especialidades<Badge
            variant="secondary"
            class="px-1.5 text-xs"
            >{{ specialties.length }}</Badge
          ></TabsTrigger
        ></TabsList
      >
      <TabsContent value="equipe" class="mt-0 space-y-3">
        <div>
          <h3 class="font-semibold">Profissionais do ateliê</h3>
          <p class="text-sm text-muted-foreground">
            Edite as funções e vincule as especialidades de cada profissional.
          </p>
        </div>
        <DataTable
          :rows="visibleTeam"
          :columns="columns"
          :filters="filters"
          :search-text="searchMember"
          :busy="loading"
          :error-message="error"
          state-key="ourive:equipe"
          record-label="profissionais"
          search-placeholder="Buscar nome, e-mail, função ou especialidade…"
          empty-title="Nenhum profissional encontrado"
          empty-description="Ajuste a busca ou os filtros. Novos profissionais são cadastrados na tela de usuários."
          @retry="load"
        >
          <template #filters>
            <Select v-model="roleFilter"
              ><SelectTrigger class="w-full sm:w-44 sm:shrink-0" aria-label="Filtrar função"
                ><SelectValue /></SelectTrigger
              ><SelectContent
                ><SelectItem value="TODOS">Todas as funções</SelectItem
                ><SelectItem v-for="role in roleOptions" :key="role.value" :value="role.value">{{
                  role.label
                }}</SelectItem
                ><SelectItem value="SEM_FUNCAO">Sem função atribuída</SelectItem></SelectContent
              ></Select
            >
            <Select v-model="specialtyFilter"
              ><SelectTrigger class="w-full sm:w-56 sm:shrink-0" aria-label="Filtrar especialidade"
                ><SelectValue /></SelectTrigger
              ><SelectContent
                ><SelectItem value="TODAS">Todas as especialidades</SelectItem
                ><SelectItem v-for="item in specialties" :key="item.id" :value="String(item.id)">{{
                  item.nome
                }}</SelectItem
                ><SelectItem value="SEM_ESPECIALIDADE">Sem especialidade</SelectItem></SelectContent
              ></Select
            >
            <Select v-model="statusFilter"
              ><SelectTrigger
                class="w-full sm:w-44 sm:shrink-0"
                aria-label="Filtrar status do profissional"
                ><SelectValue /></SelectTrigger
              ><SelectContent
                ><SelectItem value="TODOS">Todos os status</SelectItem
                ><SelectItem value="ATIVO">Ativos</SelectItem
                ><SelectItem value="INATIVO">Inativos</SelectItem></SelectContent
              ></Select
            >
          </template>
        </DataTable>
      </TabsContent>
      <TabsContent value="especialidades" class="mt-0 space-y-3">
        <div>
          <h3 class="font-semibold">Especialidades do ateliê</h3>
          <p class="text-sm text-muted-foreground">
            Consulte os vínculos com a equipe e mantenha o cadastro de habilidades.
          </p>
        </div>
        <DataTable
          :rows="catalog"
          :columns="specialtyColumns"
          :filters="catalogFilters"
          :search-text="searchSpecialty"
          :busy="loading"
          :error-message="error"
          state-key="ourive:especialidades"
          record-label="especialidades"
          search-placeholder="Buscar especialidade, descrição ou profissional…"
          empty-title="Nenhuma especialidade encontrada"
          empty-description="Ajuste os filtros ou use Nova especialidade para cadastrar uma habilidade."
          @retry="load"
        >
          <template #filters
            ><Select v-model="catalogStatus"
              ><SelectTrigger
                class="w-full sm:w-44 sm:shrink-0"
                aria-label="Filtrar status da especialidade"
                ><SelectValue /></SelectTrigger
              ><SelectContent
                ><SelectItem value="TODOS">Todos os status</SelectItem
                ><SelectItem value="ATIVA">Ativas</SelectItem
                ><SelectItem value="INATIVA">Inativas</SelectItem></SelectContent
              ></Select
            ><Select v-model="catalogLink"
              ><SelectTrigger
                class="w-full sm:w-44 sm:shrink-0"
                aria-label="Filtrar vínculos da especialidade"
                ><SelectValue /></SelectTrigger
              ><SelectContent
                ><SelectItem value="TODOS">Todos os vínculos</SelectItem
                ><SelectItem value="COM_EQUIPE">Com profissionais</SelectItem
                ><SelectItem value="SEM_EQUIPE">Sem profissionais</SelectItem></SelectContent
              ></Select
            ></template
          >
        </DataTable>
      </TabsContent>
    </Tabs>
    <ModalView
      v-model:open="editOpen"
      title="Editar profissional"
      description="Defina as responsabilidades e as especialidades deste profissional no ateliê."
      size="4xl"
      mobile-variant="dialog"
    >
      <form
        v-if="selected"
        id="ourive-equipe-form"
        class="space-y-5 px-4 sm:px-6"
        @submit.prevent="saveMember"
      >
        <div class="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/20 p-4">
          <span
            class="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
            aria-hidden="true"
            >{{ initials(selected.nome) }}</span
          >
          <div class="min-w-0 flex-1">
            <p class="break-words font-semibold">{{ selected.nome }}</p>
            <p class="break-all text-sm text-muted-foreground">{{ selected.email }}</p>
          </div>
          <BadgeCell
            :label="memberStatus(selected) === 'ATIVO' ? 'Ativo' : 'Inativo'"
            :color="memberStatus(selected) === 'ATIVO' ? 'green' : 'gray'"
            size="sm"
            :capitalize="false"
          />
        </div>
        <div class="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <fieldset :disabled="savingId != null" class="min-w-0 space-y-3">
            <legend class="mb-1 flex w-full items-center justify-between gap-2 font-semibold">
              Funções no módulo<span class="text-xs font-normal text-muted-foreground"
                >{{ selected.papeis.length }} selecionada(s)</span
              >
            </legend>
            <p class="text-xs leading-relaxed text-muted-foreground">
              Um profissional pode exercer mais de uma função.
            </p>
            <label
              v-for="role in roleOptions"
              :key="role.value"
              :for="`ourive-role-${role.value}`"
              class="flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors"
              :class="
                selected.papeis.includes(role.value)
                  ? 'border-primary/40 bg-primary/5'
                  : 'hover:bg-muted/40'
              "
              ><Checkbox
                :id="`ourive-role-${role.value}`"
                :model-value="selected.papeis.includes(role.value)"
                :aria-label="role.label"
                :disabled="savingId != null"
                class="mt-0.5"
                @update:model-value="(value) => setRole(role.value, value)"
              /><component
                :is="role.icon"
                class="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              /><span class="min-w-0"
                ><span class="block text-sm font-medium">{{ role.label }}</span
                ><span class="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{{
                  role.description
                }}</span></span
              ></label
            >
          </fieldset>
          <fieldset :disabled="savingId != null" class="min-w-0 space-y-3">
            <legend class="mb-1 flex w-full items-center justify-between gap-2 font-semibold">
              Especialidades<span class="text-xs font-normal text-muted-foreground"
                >{{ selected.especialidadeIds.length }} vinculada(s)</span
              >
            </legend>
            <p class="text-xs leading-relaxed text-muted-foreground">
              Selecione as habilidades usadas nas etapas de produção.
            </p>
            <div class="relative">
              <Search
                class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              /><Input
                v-model="specialtySearch"
                type="search"
                aria-label="Buscar especialidades para vincular"
                placeholder="Buscar especialidade…"
                class="pl-9"
              />
            </div>
            <div class="max-h-80 overflow-y-auto rounded-lg border">
              <label
                v-for="item in filteredSpecialties"
                :key="item.id"
                :for="`ourive-specialty-${item.id}`"
                class="flex cursor-pointer items-center gap-3 border-b p-3 last:border-b-0 hover:bg-muted/40"
                :class="{ 'bg-primary/5': selected.especialidadeIds.includes(item.id) }"
                ><Checkbox
                  :id="`ourive-specialty-${item.id}`"
                  :model-value="selected.especialidadeIds.includes(item.id)"
                  :aria-label="item.nome"
                  :disabled="savingId != null"
                  @update:model-value="(value) => setSpecialty(item.id, value)" /><span
                  class="min-w-0 flex-1 break-words text-sm"
                  >{{ item.nome }}</span
                ><Badge
                  v-if="item.ativo === false"
                  variant="outline"
                  class="text-xs font-normal text-muted-foreground"
                  >Inativa</Badge
                ><Check
                  v-else-if="selected.especialidadeIds.includes(item.id)"
                  class="size-4 shrink-0 text-primary"
                  aria-hidden="true"
              /></label>
              <div v-if="!filteredSpecialties.length" class="space-y-1 px-4 py-8 text-center">
                <Gem class="mx-auto mb-2 size-6 text-muted-foreground" aria-hidden="true" />
                <p class="text-sm font-medium">
                  {{
                    specialtySearch
                      ? 'Nenhuma especialidade encontrada'
                      : 'Nenhuma especialidade cadastrada'
                  }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{
                    specialtySearch
                      ? 'Tente outro termo de busca.'
                      : 'Cadastre as habilidades em Nova especialidade.'
                  }}
                </p>
              </div>
            </div>
          </fieldset>
        </div>
      </form>
      <template #footer
        ><div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-xs text-muted-foreground">As alterações serão aplicadas ao salvar.</p>
          <div class="ml-auto flex gap-2">
            <Button variant="outline" :disabled="savingId != null" @click="editOpen = false"
              >Cancelar</Button
            ><Button type="submit" form="ourive-equipe-form" :disabled="savingId != null"
              ><Check class="size-4" aria-hidden="true" />{{
                savingId != null ? 'Salvando…' : 'Salvar alterações'
              }}</Button
            >
          </div>
        </div></template
      >
    </ModalView>
    <ModalView
      v-model:open="specialtyOpen"
      :title="specialtyForm.id ? 'Editar especialidade' : 'Nova especialidade'"
      description="Cadastre uma habilidade para vincular aos profissionais e às etapas de produção."
      size="xl"
      mobile-variant="dialog"
    >
      <form
        id="ourive-specialty-form"
        class="space-y-5 px-4 sm:px-6"
        @submit.prevent="saveSpecialty"
      >
        <fieldset :disabled="savingSpecialty" class="space-y-4">
          <div class="space-y-2">
            <label for="ourive-specialty-name" class="text-sm font-medium"
              >Nome da especialidade<span class="text-destructive" aria-hidden="true">
                *</span
              ></label
            ><Input
              id="ourive-specialty-name"
              v-model="specialtyForm.nome"
              aria-label="Nome da especialidade"
              placeholder="Ex.: Cravação"
              required
              minlength="2"
            />
          </div>
          <div class="space-y-2">
            <label for="ourive-specialty-description" class="text-sm font-medium"
              >Descrição <span class="font-normal text-muted-foreground">(opcional)</span></label
            ><Textarea
              id="ourive-specialty-description"
              v-model="specialtyForm.descricao"
              placeholder="Descreva o trabalho realizado nesta especialidade."
              :rows="3"
            />
          </div>
          <div class="flex items-center justify-between gap-4 rounded-lg border p-3">
            <div>
              <label for="ourive-specialty-active" class="text-sm font-medium"
                >Especialidade ativa</label
              >
              <p class="mt-0.5 text-xs text-muted-foreground">
                Indica que esta habilidade está em uso no ateliê.
              </p>
            </div>
            <Switch
              id="ourive-specialty-active"
              v-model="specialtyForm.ativo"
              aria-label="Especialidade ativa"
              :disabled="savingSpecialty"
            />
          </div>
        </fieldset>
      </form>
      <template #footer
        ><div class="flex justify-end gap-2">
          <Button variant="outline" :disabled="savingSpecialty" @click="specialtyOpen = false"
            >Cancelar</Button
          ><Button
            type="submit"
            form="ourive-specialty-form"
            :disabled="savingSpecialty || specialtyForm.nome.trim().length < 2"
            >{{ savingSpecialty ? 'Salvando…' : 'Salvar especialidade' }}</Button
          >
        </div></template
      >
    </ModalView>
  </section>
</template>
