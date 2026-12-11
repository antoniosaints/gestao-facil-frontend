import './assets/main.css'
import './assets/style.css'
import './assets/operations.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './utils/worker'
import './utils/theme'
import Toast, { POSITION } from 'vue-toastification'
import 'vue-toastification/dist/index.css'
import { createToastContainer } from './utils/toastContainer'

import App from './App.vue'
import router from './router'
import { vTooltip } from './directives/tooltip'

import VueDatePicker from '@vuepic/vue-datepicker'
import '@vuepic/vue-datepicker/dist/main.css'

const app = createApp(App)

app.use(Toast, {
  container: createToastContainer,
  position: POSITION.TOP_RIGHT,
  transition: 'Vue-Toastification__fade',
  timeout: 1500,
  closeOnClick: true,
  pauseOnHover: true,
  newestOnTop: true,
  hideProgressBar: true,
})

app.use(createPinia())
app.use(router)

app.component('DatePicker', VueDatePicker)
app.directive('tooltip', vTooltip)

app.mount('#app')
