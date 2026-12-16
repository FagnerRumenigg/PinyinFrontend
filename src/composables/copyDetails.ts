import type { Copy, CopyCondition, WorkType } from '@/types/copy'

export interface Detail {
  label: string
  value: string
}

const TYPE_LABELS: Record<WorkType, string> = { BOOK: 'Livro', COMIC: 'HQ', MANGA: 'Mangá' }

export const CONDITION_LABELS: Record<CopyCondition, string> = {
  NEW: 'Novo',
  VERY_GOOD: 'Muito bom',
  GOOD: 'Bom',
  FAIR: 'Regular',
  DAMAGED: 'Danificado',
}

/** 39.9 as it is written here: "R$ 39,90". */
export function formatPrice(price: number): string {
  return price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** Information about this copy, leaving out what was not filled. */
export function copyOwnershipDetails(copy: Copy): Detail[] {
  return filled([
    { label: 'Estado', value: copy.condition && CONDITION_LABELS[copy.condition] },
    { label: 'Localização', value: copy.location },
    { label: 'Preço pago', value: typeof copy.price === 'number' ? formatPrice(copy.price) : null },
  ])
}

function filled(details: { label: string; value: string | null }[]): Detail[] {
  return details.filter((detail): detail is Detail => !!detail.value)
}

/** Information about the edition, leaving out what was not filled. */
export function editionDetails(copy: Copy): Detail[] {
  return filled([
    { label: 'Tipo', value: copy.type && TYPE_LABELS[copy.type] },
    { label: 'Editora', value: copy.publisher },
    { label: 'Idioma', value: copy.language },
    { label: 'Formato', value: copy.format },
    { label: 'ISBN', value: copy.isbn },
  ])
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
