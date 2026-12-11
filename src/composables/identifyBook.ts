import { readIsbn } from './barcode'
import { guessTitle } from './coverTitle'
import { findIsbnInText } from './isbn'
import { drawPhoto } from './photo'
import { readText } from './textReader'

/** What a photo told about its book, and where it was found. */
export type Identification =
  { by: 'barcode' | 'text'; isbn: string } | { by: 'title'; title: string }

/**
 * Looks for the surest sign first: the barcode, then an ISBN written in the text and, only when
 * there is none, the title of the cover. Null when the photo says nothing useful.
 */
export async function identifyBook(file: File): Promise<Identification | null> {
  const photo = await drawPhoto(file)

  const barcode = await readIsbn(photo)
  if (barcode) {
    return { by: 'barcode', isbn: barcode }
  }

  const { text, lines } = await readText(photo)
  const written = findIsbnInText(text)
  if (written) {
    return { by: 'text', isbn: written }
  }

  const title = guessTitle(lines)
  return title ? { by: 'title', title } : null
}
