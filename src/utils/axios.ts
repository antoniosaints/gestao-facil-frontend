import axios, { AxiosError, isCancel } from 'axios'
import { useAuthStore } from '@/stores/login/useAuthStore'
import { useToast } from 'vue-toastification'
import { exitSupport, isSupportActive } from '@/utils/supportSession'
import { promptAppAccess } from '@/composables/useAppAccessPrompt'

declare module 'axios' {
  interface AxiosRequestConfig {
    showAppAccessPrompt?: boolean
    _retry?: boolean
  }
}

const toast = useToast()

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Todas as consultas aguardam a mesma promessa, tanto no sucesso quanto na falha.
let refreshPromise: Promise<string> | null = null

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('gestao_facil:token')
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  async (cause: unknown) => {
    // Trocas de viewport/rota cancelam consultas. Não são falhas de sessão.
    if (isCancel(cause)) return Promise.reject(cause)
    const error = cause as AxiosError
    const auth = useAuthStore()
    const originalRequest = error.config

    const msg = (error.response?.data as any)?.message || 'Erro inesperado na requisição'
    if (
      error.config?.showAppAccessPrompt &&
      error.response &&
      localStorage.getItem('gestao_facil:token')
    ) {
      promptAppAccess(error.response.data)
    }
    console.error(msg)
    // O backend devolve 403 para JWT inválido/expirado. Isso é uma falha de
    // autenticação (e não uma falta de permissão), portanto segue o mesmo fluxo
    // de renovação usado pelo 401.
    const tokenInvalido =
      error.response?.status === 401 ||
      (error.response?.status === 403 && msg === 'Token inválido ou expirado')

    // Sessão de suporte: não tem refresh (de propósito), então um 401 aqui significa
    // expiração ou revogação. Devolve o CEO para o painel em vez de deixar a tela
    // morta — sem este bloco o 401 nem entraria no fluxo de refresh abaixo.
    if (tokenInvalido && isSupportActive()) {
      exitSupport()
      toast.info('Sessão de suporte encerrada. Você voltou para o painel CEO.')
      // window.location e não router.push: a store está hidratada com a conta do
      // assinante e precisa ser reconstruída do zero como CEO.
      window.location.href = '/admin/assinantes'
      return Promise.reject(error)
    }

    // Marca TODAS as consultas antes de aguardar: cada uma só pode ser repetida uma vez.
    if (
      tokenInvalido &&
      originalRequest &&
      !originalRequest._retry &&
      (refreshPromise || localStorage.getItem('gestao_facil:refreshToken'))
    ) {
      originalRequest._retry = true
      if (!refreshPromise) {
        refreshPromise = (async () => {
          try {
            const success = await auth.refresh()
            const newToken = localStorage.getItem('gestao_facil:token')
            if (!success || !newToken) throw new Error('Não foi possível renovar a sessão')
            toast.success('Sessão renovada!')
            return newToken
          } catch (cause) {
            auth.logout()
            toast.error('Voce precisa efetuar login!')
            throw cause
          }
        })().finally(() => { refreshPromise = null })
      }

      let newToken: string
      try {
        newToken = await refreshPromise
      } catch {
        return Promise.reject(error)
      }
      originalRequest.headers.Authorization = `Bearer ${newToken}`
      return http(originalRequest)
    }

    return Promise.reject(error)
  },
)

export default http
