import type { Copy, WorkType } from '@/types/copy'

export interface Detail {
  label: string
  value: string
}

export const TYPE_LABELS: Record<WorkType, string> = { BOOK: 'Livro', COMIC: 'HQ', MANGA: 'Mangá' }

/** 39.9 as it is written here: "R$ 39,90". */
export function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** When, where and for how much the copy was bought, leaving out what was not filled. */
export function purchaseDetails(copy: Copy): Detail[] {
  return filled([
    { label: 'Data', value: copy.acquiredOn && formatDate(copy.acquiredOn) },
    { label: 'Local', value: copy.purchasePlace },
    { label: 'Preço', value: typeof copy.price === 'number' ? formatPrice(copy.price) : null },
  ])
}

function filled(details: { label: string; value: string | null }[]): Detail[] {
  return details.filter((detail): detail is Detail => !!detail.value)
}

/** Information about the edition, leaving out what was not filled. */
export function editionDetails(copy: Copy): Detail[] {
  return filled([
    { label: 'Edição', value: copy.editionName },
    { label: 'Tipo', value: copy.type && TYPE_LABELS[copy.type] },
    { label: 'Editora', value: copy.publisher },
    { label: 'ISBN', value: copy.isbn },
    { label: 'Páginas', value: copy.pages ? String(copy.pages) : null },
  ])
}

/** A series of its own edition, where only one text fits: "Soul Eater (Perfect Edition)". */
export function seriesLabel(name: string, editionName?: string | null): string {
  return editionName ? `${name} (${editionName})` : name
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
