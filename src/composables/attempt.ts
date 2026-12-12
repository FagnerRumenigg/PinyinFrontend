import type { Ref } from 'vue'

import { ApiError } from '@/api/ApiError'

/** Runs what talks to the back-end, keeping the message of when it fails. */
export async function attempt(errorMessage: Ref<string | null>, work: () => Promise<void>) {
  errorMessage.value = null
  try {
    await work()
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error
    }
    errorMessage.value = error.message
  }
}
