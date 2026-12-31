import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import PedidosCompra from './PedidosCompra.vue'
import Sobras from './Sobras.vue'
import Equipe from './Equipe.vue'
import Pecas from './Pecas.vue'
const mocks = vi.hoisted(() => ({
  needs: vi.fn(),
  fulfill: vi.fn(),
  leftovers: vi.fn(),
  stock: vi.fn(),
  team: vi.fn(),
  specialties: vi.fn(),
  saveTeam: vi.fn(),
  saveSpecialty: vi.fn(),
  orders: vi.fn(),
  detail: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ path: '/ourive/qa' }),
}))
vi.mock('vue-toastification', () => ({
  useToast: () => ({ info: mocks.info, error: mocks.error, success: vi.fn() }),
}))
vi.mock('@/utils/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/repositories/ourive-repository', () => ({
  OuriveRepository: {
    necessidadesCompra: mocks.needs,
    atenderNecessidadeCompra: mocks.fulfill,
    sobras: mocks.leftovers,
    consolidarSobra: mocks.stock,
    equipe: mocks.team,
    especialidades: mocks.specialties,
    salvarEquipe: mocks.saveTeam,
    salvarEspecialidade: mocks.saveSpecialty,
    ordensTodas: mocks.orders,
    ordem: mocks.detail,
  },
}))
const modal = {
  props: ['open'],
  template: '<section v-if="open"><slot/><slot name="footer"/></section>',
}
async function render(component: any) {
  const w = mount(component, {
    attachTo: document.body,
    global: {
      stubs: {
        ModalView: modal,
        Select2Ajax: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template:
            '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
        },
        RouterLink: { template: '<a><slot/></a>' },
      },
    },
  })
  await flushPromises()
  return w
}
async function menu(w: ReturnType<typeof mount>, label: string, action: string) {
  await w.get(`[aria-label="${label}"]`).trigger('keydown', { key: 'Enter' })
  await flushPromises()
  const item = [...document.querySelectorAll('[role="menuitem"]')].find(
    (item) => item.textContent?.trim() === action,
  )!
  expect(item).toBeDefined()
  await new DOMWrapper(item).trigger('click')
  await flushPromises()
}
async function click(w: ReturnType<typeof mount>, text: string) {
  await w
    .findAll('button')
    .find((button) => button.text() === text)!
    .trigger('click')
  await flushPromises()
}
beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  sessionStorage.clear()
  mocks.needs.mockImplementation((status: string) =>
    Promise.resolve(
      status === 'PENDENTE'
        ? [
            {
              id: 1,
              status: 'PENDENTE',
              produtoId: 5,
              produto: { nome: 'Liga de ouro' },
              quantidadeNecessaria: 2,
              unidade: 'QUANTIDADE',
              ordemOuriveId: 10,
              ordem: { codigoRastreio: 'OUR-10', cliente: { nome: 'Marina' } },
            },
          ]
        : [],
    ),
  )
  mocks.fulfill.mockResolvedValue({})
  mocks.leftovers.mockResolvedValue([
    {
      id: 1,
      tipo: 'SOBRA',
      status: 'PENDENTE',
      unidade: 'QUANTIDADE',
      medidaInformada: 2,
      produtoOrigemId: 5,
      produtoDestinoId: 5,
      produtoOrigem: { nome: 'Material de origem' },
      ordemOuriveId: 10,
      ordem: { codigoRastreio: 'OUR-10' },
    },
  ])
  mocks.stock.mockResolvedValue({})
  mocks.team.mockResolvedValue([
    {
      id: 1,
      nome: 'Carla',
      email: 'carla@example.test',
      status: 'ATIVO',
      papeis: ['OURIVE'],
      especialidadeIds: [],
    },
  ])
  mocks.specialties.mockResolvedValue([{ id: 1, nome: 'Cravação' }])
  mocks.saveTeam.mockResolvedValue({})
  mocks.orders.mockResolvedValue([{ id: 10 }])
  mocks.detail.mockResolvedValue({
    id: 10,
    codigoRastreio: 'OUR-10',
    status: 'RECEBIDA',
    ordemServico: { Cliente: { nome: 'Marina' } },
    pecas: [{ id: 1, codigoRastreio: 'PEC-1', descricao: 'Anel', metal: 'Ouro' }],
  })
})
enableAutoUnmount(afterEach)
it('mantém a validação da compra no formulário separado da tabela', async () => {
  const w = await render(PedidosCompra)
  expect(w.get('tbody').text()).toContain('Liga de ouro')
  await menu(w, 'Ações da compra 1', 'Registrar compra')
  await w.get('input[type="number"]').setValue('0')
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.fulfill).not.toHaveBeenCalled()
  await w.get('input[type="number"]').setValue('2')
  await w.get('input[placeholder="0,00"]').setValue('12,50')
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.fulfill).toHaveBeenCalledWith(1, { quantidadeComprada: 2, custoUnitarioReal: 12.5 })
  expect(w.find('form').exists()).toBe(false)
})
it('preserva a pesagem por unidade inteira e o destino da sobra', async () => {
  const w = await render(Sobras)
  await menu(w, 'Ações do material 1', 'Classificar e consolidar')
  await w.get('input[type="number"]').setValue('1.5')
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.stock).not.toHaveBeenCalled()
  expect(mocks.info).toHaveBeenCalledWith('Materiais por quantidade devem usar números inteiros.')
  await w.get('input[type="number"]').setValue('2')
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.stock).toHaveBeenCalledWith(
    1,
    expect.objectContaining({ produtoDestinoId: 5, medidaReal: 2 }),
  )
})
it('cancelar a edição da equipe não muda funções nem salva o profissional', async () => {
  const w = await render(Equipe)
  await menu(w, 'Ações de Carla', 'Editar funções e especialidades')
  await w.get('[role="checkbox"][aria-label="Gestor"]').trigger('click')
  await click(w, 'Cancelar')
  expect(mocks.saveTeam).not.toHaveBeenCalled()
  expect(w.get('tbody').text()).not.toContain('Gestor')
  await menu(w, 'Ações de Carla', 'Editar funções e especialidades')
  expect(w.get('[role="checkbox"][aria-label="Gestor"]').attributes('aria-checked')).toBe('false')
  await w.get('[role="checkbox"][aria-label="Cravação"]').trigger('click')
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.saveTeam).toHaveBeenCalledWith(1, { papeis: ['OURIVE'], especialidadeIds: [1] })
})
it('encontra profissionais pelo nome da especialidade, sem distinguir acentos', async () => {
  mocks.team.mockResolvedValue([
    {
      id: 1,
      nome: 'Carla',
      email: 'carla@example.test',
      status: 'ATIVO',
      papeis: ['OURIVE'],
      especialidadeIds: [1],
    },
    {
      id: 2,
      nome: 'Ricardo',
      email: 'ricardo@example.test',
      status: 'INATIVO',
      papeis: [],
      especialidadeIds: [],
    },
  ])
  const w = await render(Equipe)
  await w.get('input[type="search"]').setValue('cravacao')
  await vi.waitFor(() => {
    expect(w.get('tbody').text()).toContain('Carla')
    expect(w.get('tbody').text()).not.toContain('Ricardo')
  })
})
it('a busca de especialidades na edição mantém as seleções que saíram da lista', async () => {
  mocks.specialties.mockResolvedValue([
    { id: 1, nome: 'Cravação' },
    { id: 2, nome: 'Polimento' },
  ])
  const w = await render(Equipe)
  await menu(w, 'Ações de Carla', 'Editar funções e especialidades')
  await w.get('[role="checkbox"][aria-label="Cravação"]').trigger('click')
  await w.get('[aria-label="Buscar especialidades para vincular"]').setValue('polimento')
  expect(w.find('[role="checkbox"][aria-label="Cravação"]').exists()).toBe(false)
  await w.get('[role="checkbox"][aria-label="Polimento"]').trigger('click')
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.saveTeam).toHaveBeenCalledWith(1, { papeis: ['OURIVE'], especialidadeIds: [1, 2] })
})
it('edita o cadastro da especialidade preservando descrição e status', async () => {
  mocks.specialties.mockResolvedValue([
    { id: 1, nome: 'Cravação', descricao: 'Cravação de pedras', ativo: false },
  ])
  const w = await render(Equipe)
  await w
    .get('[role="tab"][data-state="inactive"]')
    .trigger('mousedown', { button: 0, ctrlKey: false })
  await flushPromises()
  expect(w.get('tbody').text()).toContain('Inativa')
  await menu(w, 'Ações da especialidade Cravação', 'Editar especialidade')
  expect(w.get('textarea').element.value).toBe('Cravação de pedras')
  expect(w.get('[role="switch"]').attributes('aria-checked')).toBe('false')
  await w.get('[aria-label="Nome da especialidade"]').setValue('  Cravação fina  ')
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.saveSpecialty).toHaveBeenCalledWith({
    id: 1,
    nome: 'Cravação fina',
    descricao: 'Cravação de pedras',
    ativo: false,
  })
})
it('impede cadastro com nome vazio e abre um formulário limpo para nova especialidade', async () => {
  const w = await render(Equipe)
  await click(w, 'Nova especialidade')
  await w.get('[aria-label="Nome da especialidade"]').setValue(' ')
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.saveSpecialty).not.toHaveBeenCalled()
  await w.get('[aria-label="Nome da especialidade"]').setValue('Lapidação')
  await w.get('form').trigger('submit')
  await flushPromises()
  expect(mocks.saveSpecialty).toHaveBeenCalledWith({
    nome: 'Lapidação',
    descricao: '',
    ativo: true,
  })
})
it('oferece a tabela e preserva a galeria das peças', async () => {
  const w = await render(Pecas)
  expect(mocks.orders).toHaveBeenCalledOnce()
  expect(w.get('tbody').text()).toContain('PEC-1')
  await w.get('[aria-label="Visualizar galeria de peças"]').trigger('click')
  await flushPromises()
  expect(w.find('table').exists()).toBe(false)
  expect(w.text()).toContain('Anel')
  await w.get('[aria-label="Visualizar peças em lista"]').trigger('click')
  await flushPromises()
  expect(w.get('tbody').text()).toContain('PEC-1')
})
