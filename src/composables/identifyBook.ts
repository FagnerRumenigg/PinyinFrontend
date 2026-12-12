import { readIsbn } from './barcode'
import { findIsbnInText } from './isbn'
import { drawPhoto } from './photo'
import { readLines } from './photoText'
import { readSpines } from './spines'
import { SAME_TITLE_SIMILARITY, similarity } from './titleSimilarity'

/** What a photo told about one of its books, and where it was found. */
export type Identification =
  | { by: 'barcode' | 'text'; isbn: string }
  | { by: 'title'; title: string; volume: number | null; spines: number }

/**
 * The same title on several spines is a series: it is one entry, with the count of spines.
 * Readings that differ by a misread letter are the same title.
 */
function bookTitles(titles: { title: string; volume: number | null }[]): Identification[] {
  const entries: (Identification & { by: 'title' })[] = []
  for (const { title, volume } of titles) {
    const known = entries.find((entry) => similarity(entry.title, title) >= SAME_TITLE_SIMILARITY)
    if (known) {
      known.spines++
      known.volume = null
    } else {
      entries.push({ by: 'title', title, volume, spines: 1 })
    }
  }
  return entries
}

/**
 * Looks for the surest sign first: the barcode, then an ISBN written in the text and, only when
 * there is none, the titles on the spines or covers. Empty when the photo says nothing useful.
 */
export async function identifyBook(file: File): Promise<Identification[]> {
  const photo = await drawPhoto(file)

  const barcode = await readIsbn(photo)
  if (barcode) {
    return [{ by: 'barcode', isbn: barcode }]
  }

  const lines = await readLines(photo)
  const written = findIsbnInText(lines.map(({ text }) => text).join('\n'))
  if (written) {
    return [{ by: 'text', isbn: written }]
  }

  return bookTitles(readSpines(lines))
}
