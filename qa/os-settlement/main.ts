import { createApp, createCommentVNode } from 'vue'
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
window.addEventListener('pagehide', () => { if (localStorage.getItem('gestao_facil:token') === context.token) localStorage.removeItem('gestao_facil:token') })
const pinia = createPinia(); setActivePinia(pinia)
const ui = useUiStore(pinia)
ui.usuarioLogged = context.user
ui.financeiroFlags.osLancamentoAutomatico = true
ui.financeiroFlags.permitirCriacaoCobranca = false
ui.permissoes.servicos = { visualizar: true, criar: true, editar: true, excluir: true }
const { default: App } = await import('./App.vue')
const router = createRouter({ history: createWebHashHistory(), routes: [{ path: '/:pathMatch(.*)*', name: 'servicos-ordens-servicos', component: { render: () => createCommentVNode() } }] })
createApp(App, { defaults: context.defaults }).component('DatePicker', VueDatePicker).directive('tooltip', {}).use(pinia).use(router).use(Toast).mount('#app')
