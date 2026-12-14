import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createWebHashHistory } from 'vue-router'
import Toast from 'vue-toastification'
import 'vue-toastification/dist/index.css'
import '../../src/assets/main.css'
import '../../src/assets/style.css'
import http from '../../src/utils/axios'
import { useAccountCreateStore } from '../../src/stores/login/useCreateAccount'
import { DEFAULT_THEME_CUSTOMIZATION } from '../../src/utils/themeCustomization'
import { OPERATION_KEYS, type OnboardingConfig, type OnboardingPreview, type OnboardingPreviewInput } from '../../src/types/onboarding'
import Cadastro from '../../src/pages/site/CadastroSite.vue'

// Prévia local: todas as respostas são sintéticas. Nenhuma requisição é enviada.
const labels = ['Vende produtos?', 'Presta serviços ou usa ordens de serviço?', 'Usa agendamento?', 'Gerencia quadras?', 'Atua com ourivesaria?', 'Opera restaurante ou delivery?', 'Usa combos?', 'Possui contratos recorrentes?', 'Vende online?', 'Usa atendimento pelo WhatsApp?', 'Envia notificações pelo WhatsApp?', 'Emite notas fiscais?']
const config: OnboardingConfig = {
  version: 1, catalogVersion: 'qa-local',
  questions: OPERATION_KEYS.map((key, i) => ({ key, label: labels[i]! })),
  baseMenuKeys: ['dashboard', 'clientes', 'financeiro'],
  modules: [
    { codigo: 'produtos', nome: 'Produtos', menuKey: 'produtos', precoMensal: 0, status: true, ativacaoNoCadastro: true },
    { codigo: 'servicos', nome: 'Serviços', menuKey: 'servicos', precoMensal: 0, status: true, ativacaoNoCadastro: true },
    { codigo: 'atendimento', nome: 'Atendimento', menuKey: 'atendimento', precoMensal: 29.9, status: true, ativacaoNoCadastro: false },
  ],
  fonts: ['Inter', 'Roboto', 'Poppins', 'Montserrat', 'Sora'],
  themePresets: [
    { id: 'azul', nome: 'Azul', tema: DEFAULT_THEME_CUSTOMIZATION },
    { id: 'verde', nome: 'Verde', tema: { ...DEFAULT_THEME_CUSTOMIZATION, primariaLight: '#059669', primariaDark: '#10B981' } },
  ],
}
http.defaults.adapter = async (request) => {
  let data: OnboardingConfig | OnboardingPreview
  if (request.url === '/contas/onboarding/config') data = config
  else if (request.url === '/contas/onboarding/preview') {
    const input: OnboardingPreviewInput = typeof request.data === 'string' ? JSON.parse(request.data) : request.data
    const selected = input.modulosSelecionados ?? config.modules.map(m => m.codigo)
    data = { version: 1, catalogVersion: config.catalogVersion, menusSugeridos: ['produtos', 'servicos'], menusEfetivos: input.menusSelecionados ?? [...config.baseMenuKeys, 'produtos', 'servicos'], modulos: config.modules.map(m => ({ codigo: m.codigo, motivo: 'Disponível para sua operação', precoMensal: m.precoMensal, selecionado: selected.includes(m.codigo), acao: !selected.includes(m.codigo) ? 'NAO_SELECIONADO' : m.precoMensal ? 'RECOMENDAR_CONTRATACAO' : 'ATIVAR_GRATUITO' })), avisos: ['Apps pagos exigem contratação posterior.'] }
  } else throw new Error('Requisição bloqueada na prévia local; contas não são criadas.')
  return { data: { data }, status: 200, statusText: 'OK', headers: {}, config: request }
}
const pinia = createPinia()
setActivePinia(pinia)
const store = useAccountCreateStore(pinia)
Object.assign(store.form, { firstName: 'Pessoa', lastName: 'Teste', email: 'teste@example.invalid', phone: '11999999999', password: 'Preview123', storeName: 'Escritório 01' })
document.documentElement.classList.remove('dark')
const router = createRouter({ history: createWebHashHistory(), routes: [{ path: '/:pathMatch(.*)*', component: { template: '<span />' } }] })
createApp(Cadastro).use(pinia).use(router).use(Toast).mount('#app')
