import { computed, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { findInCatalog } from '@/api/catalogApi'
import type { CatalogEdition } from '@/types/catalog'

import { readIsbn } from './barcode'

/** One photo of a barcode, from its reading to the copy it became. */
export interface PhotoReading {
  key: number
  fileName: string
  status: 'reading' | 'found' | 'missing' | 'unreadable' | 'unavailable' | 'added'
  isbn?: string
  edition?: CatalogEdition
  /** Why the file could not be read, when it is not about the barcode */
  problem?: string
}

const WAITING: readonly PhotoReading['status'][] = ['reading', 'found', 'missing', 'unavailable']

/** The books being registered from photos of their barcodes, one review at a time. */
export function useBarcodeQueue() {
  const readings = shallowRef<PhotoReading[]>([])
  const hasPending = computed(() => readings.value.some(({ status }) => WAITING.includes(status)))
  // The photo whose book is being registered now
  let current: number | null = null
  let lastKey = 0

  function change(key: number, changes: Partial<PhotoReading>) {
    readings.value = readings.value.map((reading) =>
      reading.key === key ? { ...reading, ...changes } : reading,
    )
  }

  async function lookUp(key: number, isbn: string) {
    change(key, { status: 'reading', isbn })
    try {
      const edition = await findInCatalog(isbn)
      change(key, edition ? { status: 'found', edition } : { status: 'missing' })
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      change(key, { status: 'unavailable' })
    }
  }

  async function readOne(key: number, file: File) {
    let isbn: string | null
    try {
      isbn = await readIsbn(file)
    } catch (error) {
      return change(key, { status: 'unreadable', problem: (error as Error).message })
    }
    return isbn ? lookUp(key, isbn) : change(key, { status: 'unreadable' })
  }

  /** One after the other, so that the catalogs are not asked for everything at once. */
  async function read(files: File[]) {
    const added = files.map((file) => ({ key: ++lastKey, file }))
    readings.value = [
      ...readings.value,
      ...added.map(({ key, file }) => ({ key, fileName: file.name, status: 'reading' as const })),
    ]
    for (const { key, file } of added) {
      await readOne(key, file)
    }
  }

  function choose(key: number) {
    current = key
  }

  /** The person went on to something else */
  function forget() {
    current = null
  }

  /** True when the saved copy was the one of a photo. */
  function markAdded(): boolean {
    if (current === null) {
      return false
    }
    change(current, { status: 'added' })
    current = null
    return true
  }

  return { readings, hasPending, read, retry: lookUp, choose, forget, markAdded }
}
