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
  if (localStorage.getItem('gestao_facil:token') === context.token) localStorage.removeItem('gestao_facil:token')
})
const pinia = createPinia()
setActivePinia(pinia)
const { default: App } = await import('./App.vue')
const ui = useUiStore(pinia)
ui.usuarioLogged = context.user
const router = createRouter({ history: createWebHashHistory(), routes: [{ path: '/financeiro/detalhes', name: 'lancamentos-financeiro-detalhes', component: { template: '<span />' } }, { path: '/:pathMatch(.*)*', component: { template: '<span />' } }] })
createApp(App).component('DatePicker', VueDatePicker).use(pinia).use(router).use(Toast).mount('#app')
