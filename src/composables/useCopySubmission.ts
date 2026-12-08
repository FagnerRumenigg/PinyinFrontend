import type { Copy, CopyRequest } from '@/types/copy'

import { isMissingVolumeNumber, toRequest, type CopyDraft } from './copyDraft'
import { useSubmission } from './useSubmission'

export type { FieldErrors } from './useSubmission'

/** State of sending the form, either to register or to change a copy. */
export function useCopySubmission(send: (request: CopyRequest) => Promise<Copy>) {
  const submission = useSubmission(send)

  /** Returns the saved copy, or null when nothing was saved. */
  async function submit(draft: CopyDraft): Promise<Copy | null> {
    if (isMissingVolumeNumber(draft)) {
      submission.clear()
      submission.fieldErrors.value = { volume: 'Informe o número do volume.' }
      return null
    }
    return submission.submit(toRequest(draft))
  }

  return { ...submission, submit }
}
