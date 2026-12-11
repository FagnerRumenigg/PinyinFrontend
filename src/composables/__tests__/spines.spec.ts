import { describe, expect, it } from 'vitest'

import type { RecognizedLine } from '@/types/photoText'

import { readSpines } from '../spines'

function line(text: string, y: number, thickness: number, extra: Partial<RecognizedLine> = {}) {
  return { text, score: 0.95, x: 300, y, length: 300, thickness, isVertical: false, ...extra }
}

describe('readSpines', () => {
  it('reads one book for each title in a pile, ignoring the small writing', () => {
    const lines = [
      line('TERRA FORMARS', 179, 65),
      line('História de YU SASUGA', 185, 30),
      line('TERRA FORMARS', 250, 65),
      line('História de YU SASUGA', 255, 30),
      line('TERRA FORMARS', 314, 62),
    ]

    expect(readSpines(lines)).toEqual([
      { title: 'TERRA FORMARS', volume: null },
      { title: 'TERRA FORMARS', volume: null },
      { title: 'TERRA FORMARS', volume: null },
    ])
  })

  it('joins the lines of a title that is written in two', () => {
    const lines = [
      line('A REVOLUÇÃO', 100, 70),
      line('DOS BICHOS', 130, 66),
      line('George Orwell', 300, 25),
    ]

    expect(readSpines(lines)).toEqual([{ title: 'A REVOLUÇÃO DOS BICHOS', volume: null }])
  })

  it('takes the volume that is written in the line of the title', () => {
    const lines = [
      line('THEBEGINNINGAFTERTHEEND 4', 580, 60, { isVertical: true, x: 534, y: 580 }),
      line('THEBEGINNINGAFTERTHEEND 1', 640, 56, { isVertical: true, x: 890, y: 640 }),
    ]

    expect(readSpines(lines)).toEqual([
      { title: 'THEBEGINNINGAFTERTHEEND', volume: 4 },
      { title: 'THEBEGINNINGAFTERTHEEND', volume: 1 },
    ])
  })

  it('keeps digits glued to a word as part of it', () => {
    const lines = [line('Fuyuki23', 300, 60, { isVertical: true, x: 100, y: 300 })]

    expect(readSpines(lines)).toEqual([{ title: 'Fuyuki23', volume: null }])
  })

  it('reads the standing books from left to right', () => {
    const lines = [
      line('Friday', 500, 60, { isVertical: true, x: 560 }),
      line('LITTLE BIRD', 500, 55, { isVertical: true, x: 400 }),
    ]

    expect(readSpines(lines).map(({ title }) => title)).toEqual(['LITTLE BIRD', 'Friday'])
  })

  it('ignores numbers alone, noise and what the reader was not sure about', () => {
    const lines = [
      line('3', 100, 90),
      line('B', 200, 80),
      line('X#', 300, 80),
      line('Livro duvidoso', 400, 80, { score: 0.4 }),
    ]

    expect(readSpines(lines)).toEqual([])
  })
})
