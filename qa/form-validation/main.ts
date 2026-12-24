import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createWebHashHistory } from 'vue-router'
import Toast from 'vue-toastification'
import VueDatePicker from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'
import 'vue-toastification/dist/index.css'
import '../../src/assets/main.css'
import '../../src/assets/style.css'
import http from '../../src/utils/axios'
import { useUiStore } from '../../src/stores/ui/uiStore'
http.defaults.adapter = async (config) => {
  const url = new URL(config.url || '/', 'http://qa.local/')
  let data: any = { data: {}, results: [] }
  if (config.method !== 'get') {
    if (url.pathname === '/vendas/criar' || url.pathname === '/servicos/ordens') {
      window.dispatchEvent(
        new CustomEvent('qa-form-submit', {
          detail: { path: url.pathname, payload: JSON.parse(String(config.data)) },
        }),
      )
      data = { data: { id: 100 } }
    } else throw new Error('Gravações desativadas nesta prévia')
  } else if (url.pathname === '/usuarios/select2')
    data = {
      results: [
        { id: 95, label: 'Vendedor QA' },
        { id: 96, label: 'Outro vendedor QA' },
      ].filter((row) =>
        url.searchParams.get('id')
          ? String(row.id) === url.searchParams.get('id')
          : row.id === 96 &&
            row.label.toLowerCase().includes((url.searchParams.get('search') || '').toLowerCase()),
      ),
    }
  else if (url.pathname === '/clientes/select2')
    data = { results: [{ id: 30, label: 'Cliente QA' }] }
  else if (url.pathname === '/produtos/select2')
    data = { results: [{ id: 10, label: 'Produto QA' }] }
  else if (url.pathname === '/servicos/select2')
    data = { results: [{ id: 20, label: 'Serviço QA' }] }
  else if (/^\/produtos\/variantes\/\d+$/.test(url.pathname))
    data = { data: { id: 10, nome: 'Produto QA', preco: 700, estoque: 20, minimo: 1 } }
  else if (/^\/servicos\/\d+$/.test(url.pathname))
    data = { data: { id: 20, nome: 'Serviço QA', preco: 100 } }
  else if (url.pathname.includes('config')) data = { nfeHabilitado: false, nfceHabilitado: false }
  return { data, status: 200, statusText: 'OK', headers: {}, config }
}
const pinia = createPinia()
setActivePinia(pinia)
const ui = useUiStore()
ui.usuarioLogged = { id: 95, permissao: 'admin', nome: 'Vendedor QA' } as any
const { default: App } = await import('./App.vue')
const router = createRouter({
  history: createWebHashHistory(),
  routes: [{ path: '/:pathMatch(.*)*', component: { template: '<span />' } }],
})
createApp(App)
  .use(pinia)
  .use(router)
  .use(Toast)
  .component('DatePicker', VueDatePicker)
  .mount('#app')
