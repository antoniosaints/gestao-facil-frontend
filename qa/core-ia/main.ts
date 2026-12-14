import { createApp, defineComponent, h, ref } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHashHistory, RouterView, RouterLink } from 'vue-router'
import Toast from 'vue-toastification'
import '../../src/assets/main.css'
import '../../src/assets/style.css'
import 'vue-toastification/dist/index.css'
import ChatPage from '../../src/pages/agente/ChatPage.vue'
import CoreIaWidget from '../../src/components/ia/CoreIaWidget.vue'
import { useUiStore } from '../../src/stores/ui/uiStore'
import http from '../../src/utils/axios'
import { useCoreIaChat } from '../../src/composables/useCoreIaChat'
import {
  applyThemeVariables,
  DEFAULT_THEME_CUSTOMIZATION,
} from '../../src/utils/themeCustomization'

const pinia = createPinia()
const visualOnly = new URLSearchParams(window.location.search).get('visual') === '1'
function togglePreviewTheme() {
  const mode = document.documentElement.classList.contains('dark') ? 'light' : 'dark'
  document.documentElement.classList.toggle('dark', mode === 'dark')
  applyThemeVariables(DEFAULT_THEME_CUSTOMIZATION, mode)
}
const ui = useUiStore(pinia)
if (visualOnly) {
  // Prévia do layout: bloqueia chamadas externas e não cria dados ou conversas.
  http.defaults.adapter = async (request) => {
    if (request.method !== 'get') throw new Error('Envio desabilitado na prévia visual.')
    return {
      data: {
        data: request.url?.includes('/ia/uso')
          ? { totalTokens: 0, limite: null, restante: null }
          : {},
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: request,
    }
  }
  ui.usuarioLogged = { ...ui.usuarioLogged, nome: 'Pessoa Teste' }
} else {
  const context = await (await fetch('/qa/context')).json()
  localStorage.setItem('gestao_facil:token', context.token)
  window.addEventListener('pagehide', () => {
    if (localStorage.getItem('gestao_facil:token') === context.token)
      localStorage.removeItem('gestao_facil:token')
  })
  http.defaults.baseURL = '/api'
  http.defaults.headers.common.Authorization = `Bearer ${context.token}`
  ui.usuarioLogged = context.user
}
ui.appModules = { 'core-ia': true }
const saved = ref<any>(null)
async function refresh() {
  saved.value = (await http.get('/qa/state', { baseURL: '/' })).data
}
const Home = defineComponent({
  setup() {
    return () =>
      h('div', { class: 'space-y-4 p-4' }, [
        h(
          'h1',
          { class: 'text-xl font-semibold' },
          visualOnly ? 'Prévia do assistente flutuante' : 'Conferência dos dados de teste',
        ),
        h(
          'p',
          visualOnly
            ? 'Confira o encaixe do painel no botão. Nenhuma mensagem será enviada.'
            : 'Abra o Core IA pelo balão. Os cadastros abaixo vêm do banco desta conta temporária.',
        ),
        !visualOnly
          ? h(
              'button',
              { class: 'rounded-lg border px-4 py-3', onClick: refresh },
              'Atualizar conferência',
            )
          : null,
        saved.value
          ? h(
              'pre',
              {
                class: 'max-w-full overflow-auto rounded-xl border p-4 text-sm',
                'aria-label': 'Cadastros persistidos no banco de QA',
              },
              JSON.stringify(saved.value, null, 2),
            )
          : null,
      ])
  },
})
const app = createApp(
  defineComponent({
    setup() {
      // Conteúdo sintético, sem API, para conferir texto, tabela e rolagem do chat.
      const conversation = new URLSearchParams(window.location.search).get('conversation')
      if (visualOnly && (conversation === '1' || conversation === 'short')) {
        const chat = useCoreIaChat()
        chat.messages.value = [
          { id: 'visual-user', isUser: true, text: 'Mostre os produtos e o resumo do estoque.' },
          {
            id: 'visual-reply',
            isUser: false,
            text: '## Seu estoque, em um lugar só\nConsulte os produtos cadastrados, acompanhe as quantidades e prepare reposições pela conversa.\n\n| Produto | Estoque | Preço |\n| --- | --- | --- |\n| SSD de 240 GB | 10 un | R$ 245,90 |\n| Café moído | 24 un | R$ 18,50 |\n| Serviço de instalação | — | R$ 80,00 |\n\n### Próximos passos\n- Confira o produto e a quantidade que deseja repor.\n- Informe o custo unitário e a nota fiscal, se tiver.\n- Revise os dados antes de confirmar.\n\nOs produtos com estoque zero continuam disponíveis para consulta. Você pode pesquisar pelo nome, variante ou código.',
            sources: [
              { id: 'visual-help', title: 'Produtos e controle de estoque', routes: ['/produtos'] },
            ],
          },
          {
            id: 'visual-user-2',
            isUser: true,
            text: 'Posso informar só a quantidade depois de escolher o produto?',
          },
          {
            id: 'visual-reply-2',
            isUser: false,
            text: 'Sim. Depois de escolher o produto, informe apenas a quantidade.\n\nA revisão mostra o nome do produto e a quantidade para você conferir antes de confirmar a entrada. Custo e nota fiscal são opcionais.',
          },
        ]
        if (conversation === 'short')
          chat.messages.value = [
            { id: 'visual-short-user', isUser: true, text: 'Oi!' },
            { id: 'visual-short-reply', isUser: false, text: 'Olá! Como posso ajudar?' },
            {
              id: 'visual-short-user-2',
              isUser: true,
              text: 'Quero repor 10 unidades do SSD de 240 GB.',
            },
            {
              id: 'visual-short-reply-2',
              isUser: false,
              text: 'Certo! Vou preparar a entrada de **10 unidades** do **SSD de 240 GB**.\n\nVocê poderá conferir os dados antes de confirmar.',
            },
          ]
      }
      return () =>
        h('div', { class: 'flex h-dvh flex-col bg-background text-foreground' }, [
          h(
            'nav',
            {
              class:
                'hidden shrink-0 flex-wrap items-center gap-4 border-b bg-card px-4 py-3 text-sm md:flex',
            },
            [
              h(
                'strong',
                visualOnly
                  ? 'Prévia visual · Sem chamadas à API'
                  : 'QA isolado · API, Gemini e banco reais',
              ),
              h(RouterLink, { to: '/chat/ia', class: 'underline' }, () => 'Chat completo'),
              h(RouterLink, { to: '/', class: 'underline' }, () => 'Balão e conferência'),
              visualOnly
                ? h(
                    'button',
                    {
                      class: 'ml-auto rounded-md border px-3 py-1',
                      onClick: togglePreviewTheme,
                    },
                    'Alternar tema',
                  )
                : null,
            ],
          ),
          h('div', { class: 'min-h-0 flex-1' }, [h(RouterView)]),
          h(CoreIaWidget),
        ])
    },
  }),
)
app.use(pinia)
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/chat/ia', name: 'ia', component: ChatPage },
    { path: '/', component: Home },
  ],
})
app.use(router)
app.use(Toast)
app.mount('#app')
