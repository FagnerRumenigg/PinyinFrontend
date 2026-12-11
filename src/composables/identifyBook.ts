import { readIsbn } from './barcode'
import { findIsbnInText } from './isbn'
import { drawPhoto } from './photo'
import { readLines } from './photoText'
import { readSpines } from './spines'

/** What a photo told about one of its books, and where it was found. */
export type Identification =
  | { by: 'barcode' | 'text'; isbn: string }
  | { by: 'title'; title: string; volume: number | null; spines: number }

const normalized = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** The same title on several spines is a series: it is one entry, with the count of spines. */
function bookTitles(titles: { title: string; volume: number | null }[]): Identification[] {
  const entries = new Map<string, Identification & { by: 'title' }>()
  for (const { title, volume } of titles) {
    const known = entries.get(normalized(title))
    if (known) {
      known.spines++
      known.volume = null
    } else {
      entries.set(normalized(title), { by: 'title', title, volume, spines: 1 })
    }
  }
  return [...entries.values()]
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
