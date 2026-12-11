import { describe, expect, it } from 'vitest'

import type { PhotoPixels } from '@/types/photoText'

import { decodeCharacters, type Model, TextEngine } from '../engine'

// Index 0 means "no character"
const CHARACTERS = ['', 'a', 'b', ' ']

/** The answers of a recognizer for these guesses, one per slice of the line. */
function answer(guesses: number[], classes = CHARACTERS.length) {
  const data = new Float32Array(guesses.length * classes)
  guesses.forEach((guess, slice) => {
    data[slice * classes + guess] = 0.9
  })
  return data
}

describe('decodeCharacters', () => {
  it('turns the guesses into text, joining repeats and skipping the empty ones', () => {
    const { text, score } = decodeCharacters(answer([1, 1, 0, 1, 2, 2, 0]), 7, 4, CHARACTERS)

    expect(text).toBe('aab')
    expect(score).toBeCloseTo(0.9)
  })

  it('has no score when nothing was recognized', () => {
    expect(decodeCharacters(answer([0, 0]), 2, 4, CHARACTERS)).toEqual({ text: '', score: 0 })
  })
})

describe('TextEngine', () => {
  const photo: PhotoPixels = { width: 128, height: 64, data: new Uint8Array(128 * 64 * 4) }

  // A detector that marks a band across the middle of the photo
  const detector: Model = {
    async run(_input, [, , height, width]) {
      const data = new Float32Array(height! * width!)
      for (let y = Math.floor(height! * 0.4); y < Math.floor(height! * 0.6); y++) {
        data.fill(0.95, y * width! + 8, y * width! + width! - 8)
      }
      return { data, dimensions: [1, 1, height!, width!] }
    },
  }

  it('finds the text and reads it', async () => {
    const recognizer: Model = {
      async run() {
        return { data: answer([1, 0, 2, 3, 1]), dimensions: [1, 5, CHARACTERS.length] }
      },
    }

    const lines = await new TextEngine(detector, recognizer, CHARACTERS).read(photo)

    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({ text: 'ab a', isVertical: false })
    expect(lines[0]!.x).toBeGreaterThan(40)
    expect(lines[0]!.length).toBeGreaterThan(80)
  })

  it('keeps the reading, upright or upside down, that the recognizer is surer of', async () => {
    let calls = 0
    const recognizer: Model = {
      async run() {
        // The first reading of the line is upright, the second is upside down
        const isUpsideDown = calls++ % 2 === 1
        const data = answer(isUpsideDown ? [2, 2] : [1, 1])
        if (!isUpsideDown) {
          data.fill(0.3, 0, data.length)
          data[1] = 0.4
          data[CHARACTERS.length + 1] = 0.4
        }
        return { data, dimensions: [1, 2, CHARACTERS.length] }
      },
    }

    const [line] = await new TextEngine(detector, recognizer, CHARACTERS).read(photo)

    expect(line!.text).toBe('b')
  })
})
