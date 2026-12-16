import { registerSeries } from '@/api/seriesApi'
import type { SeriesRegistration } from '@/types/series'

import type { CopyDraft } from './copyDraft'
import { MAXIMUM_VOLUMES, parseVolumes, toSeriesRequest } from './seriesRegistration'
import { useSubmission } from './useSubmission'

/** State of sending the form that registers the volumes of a work at once. */
export function useSeriesSubmission() {
  const submission = useSubmission(registerSeries)

  /** Returns what was registered, or null when nothing was sent or saved. */
  async function submit(draft: CopyDraft, typed: string): Promise<SeriesRegistration | null> {
    const volumes = parseVolumes(typed)
    if (volumes === null) {
      submission.clear()
      submission.fieldErrors.value = {
        volumes: `Informe quantos volumes, de 1 a ${MAXIMUM_VOLUMES}.`,
      }
      return null
    }
    return submission.submit(toSeriesRequest(draft, volumes))
  }

  return { ...submission, submit }
}
