/** A line of text found in a photo, with how big it is and how sure the reader was. */
export interface TextLine {
  text: string
  height: number
  confidence: number
}

const MINIMUM_CONFIDENCE = 55
const MINIMUM_LETTERS = 3
const MINIMUM_LETTER_SHARE = 0.6
// Titles are the biggest letters of a cover; the lines almost as big belong to them too
const TITLE_SIZE_SHARE = 0.75
const MAXIMUM_WORDS = 8

const LETTERS = /\p{L}/gu

function isReadable({ text, confidence }: TextLine): boolean {
  const letters = text.match(LETTERS)?.length ?? 0
  const share = letters / text.replace(/\s/g, '').length
  return (
    confidence >= MINIMUM_CONFIDENCE && letters >= MINIMUM_LETTERS && share >= MINIMUM_LETTER_SHARE
  )
}

/** The title a cover most likely has: its biggest readable lines, or null when none are. */
export function guessTitle(lines: TextLine[]): string | null {
  const readable = lines.filter(isReadable)
  const biggest = Math.max(0, ...readable.map(({ height }) => height))
  const words = readable
    .filter(({ height }) => height >= biggest * TITLE_SIZE_SHARE)
    .flatMap(({ text }) => text.replace(/[^\p{L}\p{N}' -]/gu, ' ').split(/\s+/))
    .filter(Boolean)
    .slice(0, MAXIMUM_WORDS)
  return words.length ? words.join(' ') : null
}
