import { ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'

/** Messages by form field. */
export type FieldErrors = Record<string, string>

/** State of sending something to the back-end, whatever the form. */
export function useSubmission<Request, Result>(send: (request: Request) => Promise<Result>) {
  const isSaving = ref(false)
  const errorMessage = ref<string | null>(null)
  const fieldErrors = shallowRef<FieldErrors>({})

  /** Returns the answer, or null when nothing was saved. */
  async function submit(request: Request): Promise<Result | null> {
    if (isSaving.value) {
      return null
    }
    clear()
    isSaving.value = true
    try {
      return await send(request)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      showError(error)
      return null
    } finally {
      isSaving.value = false
    }
  }

  function clear() {
    errorMessage.value = null
    fieldErrors.value = {}
  }

  function showError(error: ApiError) {
    // "authors[0]" belongs to the "authors" field of the form
    fieldErrors.value = Object.fromEntries(
      error.fields.map(({ field, message }) => [field.replace(/\[\d+\]$/, ''), message]),
    )
    if (error.fields.length === 0) {
      errorMessage.value = error.message
    }
  }

  return { isSaving, errorMessage, fieldErrors, submit, clear }
}
