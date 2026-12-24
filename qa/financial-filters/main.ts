import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createWebHashHistory } from 'vue-router'
import Toast from 'vue-toastification'
import VueDatePicker from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import 'vue-toastification/dist/index.css'
import '../../src/assets/main.css'
import '../../src/assets/style.css'
import '../../src/assets/operations.css'
import http from '../../src/utils/axios'
import { useUiStore } from '../../src/stores/ui/uiStore'
const context = await (await fetch('/qa/context')).json()
http.defaults.baseURL = '/api'
localStorage.setItem('gestao_facil:token', context.token)
window.addEventListener('pagehide', () => {
  if (localStorage.getItem('gestao_facil:token') === context.token)
    localStorage.removeItem('gestao_facil:token')
})
const pinia = createPinia()
setActivePinia(pinia)
const { default: App } = await import('./App.vue')
const ui = useUiStore(pinia)
ui.usuarioLogged = context.user
Object.assign(ui.permissoes.financeiro, {
  visualizar: true,
  criar: true,
  editar: true,
  excluir: true,
})
ui.contaInfo = { id: context.user.contaId } as any
const { default: Home } = await import('../../src/pages/financeiro/lancamentos/Home.vue')
const { default: ContaDetalhes } = await import('../../src/pages/financeiro/contas/Detalhes.vue')
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'financeiro-contas', component: Home },
    { path: '/financeiro/contas/:id', name: 'financeiro-conta-detalhes', component: ContaDetalhes },
    { path: '/:pathMatch(.*)*', component: { template: '<span />' } },
  ],
})
createApp(App, { contaId: context.contas[0].id })
  .component('DatePicker', VueDatePicker)
  .use(pinia)
  .use(router)
  .use(Toast)
  .mount('#app')
