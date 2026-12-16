import { ref, watch } from 'vue'

import { ApiError } from '@/api/ApiError'

import { useSubmission } from './useSubmission'

/**
 * Saving a new name. When it belongs to another entry, the service refuses until the person
 * confirms that the two are to be joined; typing another name asks again.
 */
export function useRename(typedName: () => string, save: (merge: boolean) => Promise<void>) {
  const isMergeAsked = ref(false)
  const { isSaving, errorMessage, fieldErrors, submit } = useSubmission(async (merge: boolean) => {
    try {
      await save(merge)
    } catch (error) {
      isMergeAsked.value = error instanceof ApiError && error.status === 409
      throw error
    }
    return true
  })
  watch(typedName, () => (isMergeAsked.value = false))

  /** true when it was saved. */
  async function confirm(): Promise<boolean> {
    return !!(await submit(isMergeAsked.value))
  }

  return { isMergeAsked, isSaving, errorMessage, fieldErrors, confirm }
}
