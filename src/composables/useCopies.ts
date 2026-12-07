import { ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { listCopies } from '@/api/copiesApi'
import type { CopySummary } from '@/types/copy'

export function useCopies() {
  const copies = shallowRef<CopySummary[]>([])
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)

  async function load() {
    isLoading.value = true
    errorMessage.value = null
    try {
      copies.value = (await listCopies()).items
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      errorMessage.value = error.message
    } finally {
      isLoading.value = false
    }
  }

  return { copies, isLoading, errorMessage, load }
}
