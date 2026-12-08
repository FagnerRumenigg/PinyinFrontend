import { ref } from 'vue'

import { ApiError } from '@/api/ApiError'
import { checkService } from '@/api/healthApi'

export type ServiceStatus = 'checking' | 'ready' | 'unavailable'

export function useServiceStatus() {
  const status = ref<ServiceStatus>('checking')

  async function check() {
    status.value = 'checking'
    try {
      await checkService()
      status.value = 'ready'
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      // A service that answers with an error is up: each screen shows what went wrong
      status.value = error.isUnavailable ? 'unavailable' : 'ready'
    }
  }

  return { status, check }
}
