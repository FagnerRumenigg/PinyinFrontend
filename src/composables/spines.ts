import type { RecognizedLine } from '@/types/photoText'

/** What one book of a pile or a row says on its spine or cover. */
export interface SpineReading {
  title: string
  /** Only when it is written in the same line as the title, which is when it can be trusted */
  volume: number | null
}

const MINIMUM_SCORE = 0.8
const MINIMUM_LETTERS = 3
// The title is the biggest writing of a spine; what is nearly as big belongs to it
const TITLE_SIZE_SHARE = 0.75
const BIGGEST_SIZE_PERCENTILE = 0.9
// Writings this close, across the pile, are the lines of one title
const SAME_TITLE_GAP_SHARE = 0.5
const MAXIMUM_WORDS = 8
const LETTERS = /\p{L}/gu
// Digits glued to a word ("Fuyuki23") are part of it; a volume is set apart
const TRAILING_VOLUME = /^(.*\p{L}.*?)\s+(\d{1,3})$/u

function letters(text: string): number {
  return text.match(LETTERS)?.length ?? 0
}

/** Where a line is along the direction in which the books are lined up. */
function position(line: RecognizedLine): number {
  return line.isVertical ? line.x : line.y
}

function cleaned(text: string): string {
  return text.replace(/[^\p{L}\p{N}'’&.,:!?-]+/gu, ' ').trim()
}

function splitVolume(text: string): SpineReading {
  const match = TRAILING_VOLUME.exec(text)
  return match
    ? { title: match[1]!.trim(), volume: Number(match[2]) }
    : { title: text, volume: null }
}

/** The books of one direction: pile (text lying) or row (text standing) of spines. */
function spinesOf(lines: RecognizedLine[]): SpineReading[] {
  const sizes = lines.map(({ thickness }) => thickness).sort((a, b) => a - b)
  const biggest = sizes[Math.floor(BIGGEST_SIZE_PERCENTILE * (sizes.length - 1))] ?? 0
  const titles = lines
    .filter(({ thickness }) => thickness >= TITLE_SIZE_SHARE * biggest)
    .sort((a, b) => position(a) - position(b))
  const spines: RecognizedLine[][] = []
  for (const line of titles) {
    const lastSpine = spines[spines.length - 1]
    const previous = lastSpine?.[lastSpine.length - 1]
    const gap = previous ? position(line) - position(previous) : Infinity
    const closeness = SAME_TITLE_GAP_SHARE * Math.max(line.thickness, previous?.thickness ?? 0)
    if (gap < closeness) {
      lastSpine!.push(line)
    } else {
      spines.push([line])
    }
  }
  return spines.map((spine) => {
    const words = cleaned(spine.map(({ text }) => text).join(' ')).split(/\s+/)
    return splitVolume(words.slice(0, MAXIMUM_WORDS).join(' '))
  })
}

/**
 * The books that a photo of spines or covers shows, in the order they are lined up. Books of
 * a pile (text lying down) and of a row (text standing) may share a photo.
 */
export function readSpines(lines: RecognizedLine[]): SpineReading[] {
  const readable = lines.filter(
    ({ score, text }) => score >= MINIMUM_SCORE && letters(text) >= MINIMUM_LETTERS,
  )
  return [true, false].flatMap((isVertical) =>
    spinesOf(readable.filter((line) => line.isVertical === isVertical)),
  )
}
