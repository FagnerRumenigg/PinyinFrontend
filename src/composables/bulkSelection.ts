import type { CopyListItem } from '@/types/copy'

/** A series or an author, with the copies that are of it. */
export interface CopyGroup {
  name: string
  copies: CopyListItem[]
}

const compareText = new Intl.Collator('pt-BR', { numeric: true }).compare

/** Series by series and volume by volume, so that marked books go to the shelf in order. */
export function inShelfOrder(copies: CopyListItem[]): CopyListItem[] {
  return [...copies].sort(
    (one, other) =>
      // Copies without a series come after the ones with it
      Number(!one.series) - Number(!other.series) ||
      compareText(one.series ?? '', other.series ?? '') ||
      (one.volume ?? 0) - (other.volume ?? 0) ||
      compareText(one.title, other.title),
  )
}

/** The groups in alphabetical order; a copy may be in more than one, as with two authors. */
export function groupCopies(
  copies: CopyListItem[],
  namesOf: (copy: CopyListItem) => string[],
): CopyGroup[] {
  const groups = new Map<string, CopyListItem[]>()
  for (const copy of copies) {
    for (const name of namesOf(copy)) {
      groups.set(name, [...(groups.get(name) ?? []), copy])
    }
  }
  return [...groups]
    .map(([name, grouped]) => ({ name, copies: grouped }))
    .sort((one, other) => compareText(one.name, other.name))
}
