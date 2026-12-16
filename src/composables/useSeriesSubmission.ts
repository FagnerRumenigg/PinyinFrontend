import { registerSeries } from '@/api/seriesApi'
import type { SeriesRegistration } from '@/types/series'

import { isInvalidPrice, type CopyDraft } from './copyDraft'
import { MAXIMUM_VOLUMES, parseVolumes, toSeriesRequest } from './seriesRegistration'
import { useSubmission } from './useSubmission'

/** State of sending the form that registers the volumes of a work at once. */
export function useSeriesSubmission() {
  const submission = useSubmission(registerSeries)

  /** Returns what was registered, or null when nothing was sent or saved. */
  async function submit(draft: CopyDraft, typed: string): Promise<SeriesRegistration | null> {
    const volumes = parseVolumes(typed)
    if (volumes === null) {
      return reject('volumes', `Informe quantos volumes, de 1 a ${MAXIMUM_VOLUMES}.`)
    }
    if (isInvalidPrice(draft)) {
      return reject('price', 'Informe o preço assim: 39,90.')
    }
    return submission.submit(toSeriesRequest(draft, volumes))
  }

  function reject(field: string, message: string): null {
    submission.clear()
    submission.fieldErrors.value = { [field]: message }
    return null
  }

  return { ...submission, submit }
}
