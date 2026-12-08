import { ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import type { Copy, CopyRequest } from '@/types/copy'

import { isMissingVolumeNumber, toRequest, type CopyDraft } from './copyDraft'

/** Messages by form field. */
export type FieldErrors = Record<string, string>

/** State of sending the form, either to register or to change a copy. */
export function useCopySubmission(send: (request: CopyRequest) => Promise<Copy>) {
  const isSaving = ref(false)
  const errorMessage = ref<string | null>(null)
  const fieldErrors = shallowRef<FieldErrors>({})

  /** Returns the saved copy, or null when nothing was saved. */
  async function submit(draft: CopyDraft): Promise<Copy | null> {
    if (isSaving.value) {
      return null
    }
    errorMessage.value = null
    fieldErrors.value = {}
    if (isMissingVolumeNumber(draft)) {
      fieldErrors.value = { volume: 'Informe o número do volume.' }
      return null
    }

    isSaving.value = true
    try {
      return await send(toRequest(draft))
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

  function showError(error: ApiError) {
    // "authors[0]" belongs to the "authors" field of the form
    fieldErrors.value = Object.fromEntries(
      error.fields.map(({ field, message }) => [field.replace(/\[\d+\]$/, ''), message]),
    )
    if (error.fields.length === 0) {
      errorMessage.value = error.message
    }
  }

  return { isSaving, errorMessage, fieldErrors, submit }
}
