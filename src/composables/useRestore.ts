import { restoreCopy } from '@/api/removalsApi'

import { useNotice } from './useNotice'
import { useSubmission } from './useSubmission'

/** Brings a copy back to the collection and says so. */
export function useRestore() {
  const { notify } = useNotice()
  const { isSaving, errorMessage, submit } = useSubmission(async (id: number) => {
    await restoreCopy(id)
    return true
  })

  /** Returns whether the copy came back. */
  async function restore(id: number, title: string): Promise<boolean> {
    const isRestored = (await submit(id)) ?? false
    if (isRestored) {
      notify(`“${title}” voltou para o acervo.`)
    }
    return isRestored
  }

  return { isRestoring: isSaving, restoreError: errorMessage, restore }
}
