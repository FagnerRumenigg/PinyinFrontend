/** How alike a title read from a photo must be to a catalog title to be taken as the same. */
export const SAME_TITLE_SIMILARITY = 0.9

// What follows these in a catalog title is the edition, not the name of the work
const EDITION_SUFFIX = /\s*(?::|,|\(|\s-\s|\s(?:vol(?:ume)?\.?|v\.|n[ºo°]\.?|#)\s*\d).*$/iu

/** Letters and digits only, without accents or case: spaces are not trusted in a photo reading. */
export function squashed(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '')
}

function distance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let row = 1; row <= a.length; row++) {
    const current = [row]
    for (let column = 1; column <= b.length; column++) {
      const substitution = previous[column - 1]! + (a[row - 1] === b[column - 1] ? 0 : 1)
      current[column] = Math.min(previous[column]! + 1, current[column - 1]! + 1, substitution)
    }
    previous = current
  }
  return previous[b.length]!
}

/** From 0 (nothing in common) to 1 (the same letters and digits). */
export function similarity(first: string, second: string): number {
  const a = squashed(first)
  const b = squashed(second)
  const longest = Math.max(a.length, b.length)
  return longest === 0 ? 0 : 1 - distance(a, b) / longest
}

/** The words in alphabetical order, for titles that say the same things in another order. */
function sortedWords(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .sort()
    .join('')
}

/** How well a title from a photo fits a catalog title, with or without its edition details. */
export function titleSimilarity(read: string, catalogTitle: string): number {
  const sameWords = similarity(sortedWords(read), sortedWords(catalogTitle))
  return Math.max(
    similarity(read, catalogTitle),
    similarity(read, catalogTitle.replace(EDITION_SUFFIX, '')),
    sameWords,
  )
}

/** What to ask the catalog, from the surest wording to the loosest: the whole title, then less. */
export function searchWordings(title: string): string[] {
  const words = title.split(/\s+/).filter(Boolean)
  const wordings = [title]
  if (words.length > 2) {
    wordings.push(words.slice(0, -1).join(' '))
  }
  return wordings
}
