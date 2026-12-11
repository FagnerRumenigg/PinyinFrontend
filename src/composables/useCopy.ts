import { ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { getCopy } from '@/api/copiesApi'
import type { Copy } from '@/types/copy'

import { holdScreen } from './motion'

export function useCopy(id: number) {
  const copy = shallowRef<Copy | null>(null)
  const errorMessage = ref<string | null>(null)

  async function fetch() {
    errorMessage.value = null
    try {
      copy.value = await getCopy(id)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      errorMessage.value = error.message
    }
  }

  const load = () => holdScreen(fetch())

  return { copy, errorMessage, load }
}
