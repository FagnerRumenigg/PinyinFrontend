import type { Copy, WorkType } from '@/types/copy'

export interface Detail {
  label: string
  value: string
}

const TYPE_LABELS: Record<WorkType, string> = { BOOK: 'Livro', COMIC: 'HQ', MANGA: 'Mangá' }

/** Information about the edition, leaving out what was not filled. */
export function editionDetails(copy: Copy): Detail[] {
  return [
    { label: 'Tipo', value: copy.type && TYPE_LABELS[copy.type] },
    { label: 'Editora', value: copy.publisher },
    { label: 'Idioma', value: copy.language },
    { label: 'Formato', value: copy.format },
    { label: 'ISBN', value: copy.isbn },
  ].filter((detail): detail is Detail => !!detail.value)
}

export function volumeLabel(volume: number | null): string {
  if (volume === null) {
    return ''
  }
  return volume === 0 ? 'Volume único' : `Volume ${volume}`
}

/** The date of the computer, in the format of the date fields: "2026-11-17". */
export function today(): string {
  return new Date().toLocaleDateString('sv')
}

/** Turns "2026-11-20" into "20/11/2026" without going through time zones. */
export function formatDate(isoDate: string): string {
  return isoDate.split('-').reverse().join('/')
}
