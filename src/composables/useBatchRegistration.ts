import { computed, reactive, ref } from 'vue'

import { ApiError } from '@/api/ApiError'
import { createCopy, listCopies } from '@/api/copiesApi'

import { buildRows, isReady, requestOf, volumesOf, type BatchRow } from './batchRows'
import { COVER_NOT_SAVED, withCover } from './coverImage'
import { rememberMoment } from './copyMoments'
import { SAME_TITLE_SIMILARITY, titleSimilarity } from './titleSimilarity'
import type { PhotoReading } from './usePhotoQueue'

const SIMILAR_COPIES_ASKED = 10

/** The books read from photos, checked by the person and registered all at once. */
export function useBatchRegistration(
  readings: PhotoReading[],
  onCoverNotSaved: (text: string) => void,
) {
  const rows = reactive(buildRows(readings))
  const isSaving = ref(false)
  const selected = computed(() => rows.filter(({ selected }) => selected))
  const canRegister = computed(
    () => !isSaving.value && selected.value.length > 0 && selected.value.every(isReady),
  )

  /** A row whose book the library already has is not registered again unless the person wants. */
  async function warnAboutRepeated() {
    for (const row of rows) {
      try {
        const { items } = await listCopies(0, row.title, {
          sort: 'TITLE',
          size: SIMILAR_COPIES_ASKED,
        })
        const volumes = volumesOf(row)
        const repeated = items.find(
          (copy) =>
            (!!row.isbn && copy.isbn === row.isbn) ||
            (titleSimilarity(row.title, copy.title) >= SAME_TITLE_SIMILARITY &&
              (copy.volume === null || volumes.includes(null) || volumes.includes(copy.volume))),
        )
        if (repeated) {
          row.warning = `Já há «${repeated.title}» na biblioteca.`
          row.selected = false
        }
      } catch (error) {
        if (!(error instanceof ApiError)) {
          throw error
        }
        // Without the check the row is still usable
      }
    }
  }

  async function registerRow(row: BatchRow) {
    const volumes = volumesOf(row)
    const ofMany = volumes.length > 1
    const send = withCover(
      createCopy,
      () => (ofMany ? undefined : (row.cover ?? undefined)),
      () => onCoverNotSaved(COVER_NOT_SAVED),
    )
    row.state = 'waiting'
    row.problem = null
    // After a failure, a new attempt goes on from the copy that was not saved
    for (const volume of volumes.slice(row.savedCount)) {
      const saved = await send(requestOf(row, volume, ofMany))
      rememberMoment(saved.id, 'arrived')
      row.savedCount++
    }
    row.state = 'saved'
    row.selected = false
  }

  /** One row after the other. Returns the readings whose books were registered. */
  async function register(): Promise<number[]> {
    isSaving.value = true
    const registered: number[] = []
    try {
      for (const row of selected.value) {
        try {
          await registerRow(row)
          registered.push(row.key)
        } catch (error) {
          if (!(error instanceof ApiError)) {
            throw error
          }
          row.state = 'failed'
          row.problem = error.message
        }
      }
    } finally {
      isSaving.value = false
    }
    return registered
  }

  return { rows, selected, canRegister, isSaving, warnAboutRepeated, register }
}
