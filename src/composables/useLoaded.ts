import { ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'

import { holdScreen } from './motion'

/** Something asked to the back-end, with the message of when it fails. */
export function useLoaded<Value>(fetch: () => Promise<Value>) {
  const value = shallowRef<Value | null>(null)
  const errorMessage = ref<string | null>(null)
  // The answer of a previous request is ignored when it arrives late
  let latest = 0

  async function refresh() {
    const request = ++latest
    errorMessage.value = null
    try {
      const answer = await fetch()
      if (request === latest) {
        value.value = answer
      }
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      if (request === latest) {
        errorMessage.value = error.message
      }
    }
  }

  const load = () => holdScreen(refresh())

  return { value, errorMessage, load }
}
