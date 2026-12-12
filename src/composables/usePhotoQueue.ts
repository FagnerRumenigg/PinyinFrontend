import { computed, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { findInCatalog, searchCatalog } from '@/api/catalogApi'
import type { CatalogEdition } from '@/types/catalog'

import { identifyBook, type Identification } from './identifyBook'
import { SAME_TITLE_SIMILARITY, searchWordings, titleSimilarity } from './titleSimilarity'

/** One photo of a book, from its reading to the copy it became. */
export interface PhotoReading {
  key: number
  fileName: string
  status: 'reading' | 'found' | 'choosing' | 'missing' | 'unreadable' | 'unavailable' | 'added'
  /** What in the photo led to the book */
  by?: Identification['by']
  isbn?: string
  /** What the cover or spine seems to say, when there is no ISBN */
  title?: string
  /** The volume, when it was written beside the title */
  volume?: number | null
  /** How many spines had this title: more than one is a series */
  spines?: number
  edition?: CatalogEdition
  /** The books a title may be, for the person to choose from */
  candidates?: CatalogEdition[]
  /** Why the file could not be read, when it is not about the book */
  problem?: string
}

const WAITING: readonly PhotoReading['status'][] = [
  'reading',
  'found',
  'choosing',
  'missing',
  'unavailable',
]
const MAXIMUM_CANDIDATES = 5

/** Only what is as good as the same title, the closest first: the rest is another book. */
function sameTitle(title: string, editions: CatalogEdition[]): CatalogEdition[] {
  return editions
    .map((edition) => ({ edition, score: titleSimilarity(title, edition.title) }))
    .filter(({ score }) => score >= SAME_TITLE_SIMILARITY)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAXIMUM_CANDIDATES)
    .map(({ edition }) => edition)
}

/** The books being registered from photos of them, one review at a time. */
export function usePhotoQueue() {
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

  async function ofCatalog(key: number, ask: () => Promise<void>) {
    try {
      await ask()
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      change(key, { status: 'unavailable' })
    }
  }

  function lookUp(key: number, isbn: string, by: PhotoReading['by']) {
    change(key, { status: 'reading', isbn, by })
    return ofCatalog(key, async () => {
      const edition = await findInCatalog(isbn)
      change(key, edition ? { status: 'found', edition } : { status: 'missing' })
    })
  }

  function lookUpTitle(key: number, title: string, volume: number | null, spines: number) {
    change(key, { status: 'reading', title, volume, spines, by: 'title' })
    return ofCatalog(key, async () => {
      for (const wording of searchWordings(title)) {
        const candidates = sameTitle(wording, await searchCatalog(wording))
        if (candidates.length) {
          return change(key, { status: 'choosing', candidates })
        }
      }
      change(key, { status: 'missing' })
    })
  }

  function lookFor(key: number, found: Identification) {
    return found.by === 'title'
      ? lookUpTitle(key, found.title, found.volume, found.spines)
      : lookUp(key, found.isbn, found.by)
  }

  /** A photo may show many books: the first takes the place of the photo, the others come after. */
  function showBooks(key: number, count: number): number[] {
    const keys = [key, ...Array.from({ length: count - 1 }, () => ++lastKey)]
    readings.value = readings.value.flatMap((reading) =>
      reading.key === key
        ? [
            reading,
            ...keys.slice(1).map((extra) => ({
              key: extra,
              fileName: reading.fileName,
              status: 'reading' as const,
            })),
          ]
        : [reading],
    )
    return keys
  }

  async function readOne(key: number, file: File) {
    let found: Identification[]
    try {
      found = await identifyBook(file)
    } catch (error) {
      return change(key, { status: 'unreadable', problem: (error as Error).message })
    }
    if (!found.length) {
      return change(key, { status: 'unreadable' })
    }
    const keys = showBooks(key, found.length)
    for (const [index, identification] of found.entries()) {
      await lookFor(keys[index]!, identification)
    }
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

  /** Asks the catalog again, for what a photo had already told. */
  function retry(key: number) {
    const { isbn, title, volume, spines, by } = readings.value.find(
      (reading) => reading.key === key,
    )!
    return isbn ? lookUp(key, isbn, by) : lookUpTitle(key, title!, volume ?? null, spines ?? 1)
  }

  function choose(key: number) {
    current = key
  }

  /** The person took one of the books a title may be. */
  function pick(key: number, edition: CatalogEdition) {
    change(key, { edition, isbn: edition.isbn })
    current = key
  }

  /** Books registered together, away from the review of one photo. */
  function markAddedAll(keys: number[]) {
    readings.value = readings.value.map((reading) =>
      keys.includes(reading.key) ? { ...reading, status: 'added' as const } : reading,
    )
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

  return { readings, hasPending, read, retry, choose, pick, forget, markAdded, markAddedAll }
}
