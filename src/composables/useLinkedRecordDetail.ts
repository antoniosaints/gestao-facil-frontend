import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { linkedRecordId } from '@/components/navigation/linkedRecord'
import { useLinkedRecordModal } from './useLinkedRecordModal'
import { useViewRequest } from './useViewRequest'

/** Abre o registro vinculado mesmo fora da página/filtro atual da listagem. */
export function useLinkedRecordDetail<T>(options: {
  query: string
  isOpen: () => boolean
  fetch: (id: number) => Promise<T>
  show: (record: T) => void
  close: () => void
}) {
  const route = useRoute()
  const toast = useToast()
  const request = useViewRequest()
  useLinkedRecordModal({
    getId: () => route.query[options.query],
    isOpen: options.isOpen,
    show: async id => {
      const loaded = await request.run(() => options.fetch(id), record => {
        if (linkedRecordId(route.query[options.query]) === id) options.show(record)
      })
      if (!loaded && request.error.value) toast.error('Não foi possível abrir o registro vinculado. Ele pode ter sido removido ou estar indisponível para seu acesso.')
    },
    close: options.close,
    returnTo: () => ({ query: { ...route.query, [options.query]: undefined } }),
  })
  return request
}
